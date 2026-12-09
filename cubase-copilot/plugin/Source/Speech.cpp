#include "Speech.h"
#include "whisper.h"

#include <algorithm>
#include <chrono>
#include <cctype>
#include <cmath>
#include <string>
#include <vector>

namespace copilot
{
    // Whisper encodes a 30 s window (1500 frames of 20 ms) whatever the length; a spoken request is a few seconds, so
    // the window is cut to the audio plus a margin, which makes encoding several times faster (base: 577 → 92 ms).
    static constexpr int framesPerSecond = 50, marginFrames = 64, fullWindow = 1500;

    Speech::Speech (const std::string& modelPath, int threads_) : threads (std::max (1, threads_))
    {
        auto params = whisper_context_default_params();
        ctx = whisper_init_from_file_with_params (modelPath.c_str(), params);
    }

    Speech::~Speech()
    {
        if (ctx != nullptr)
            whisper_free (ctx);
    }

    static whisper_full_params baseParams (int threads)
    {
        auto p = whisper_full_default_params (WHISPER_SAMPLING_GREEDY);
        p.n_threads = threads;
        p.print_progress = p.print_realtime = p.print_timestamps = p.print_special = false;
        p.no_timestamps = true;
        p.single_segment = true;
        p.suppress_blank = true;
        p.suppress_nst = true;         // no "[MUSIC PLAYING]" and the like
        p.temperature_inc = 0.0f;      // no retries at higher temperature: they tripled the time on unclear audio
        p.max_tokens = 64;             // a spoken request; stops a repetition loop early
        return p;
    }

    // whisper_lang_auto_detect encodes with the window of the last whisper_full call, so a short silent run sets it.
    void Speech::fitWindow (int frames)
    {
        if (frames == audioCtx)
            return;
        auto p = baseParams (threads);
        p.language = "en";
        p.audio_ctx = frames;
        p.max_tokens = 1;
        std::vector<float> silence ((size_t) 16000, 0.0f);
        whisper_full (ctx, p, silence.data(), (int) silence.size());
        audioCtx = frames;
    }

    // Push-to-talk audio starts and ends with silence, which the language detector reads as noise ("[MUSIC PLAYING]"):
    // keep from 0.2 s before the first loud 20 ms frame to 0.3 s after the last one.
    static std::vector<float> trimSilence (const std::vector<float>& pcm)
    {
        const size_t frame = 320;   // 20 ms at 16 kHz
        float peak = 0;
        for (float x : pcm) peak = std::max (peak, std::abs (x));
        const float gate = std::max (0.01f, peak * 0.1f);
        size_t first = pcm.size(), last = 0;
        for (size_t i = 0; i + frame <= pcm.size(); i += frame)
        {
            float e = 0;
            for (size_t k = i; k < i + frame; ++k) e = std::max (e, std::abs (pcm[k]));
            if (e >= gate) { first = std::min (first, i); last = i + frame; }
        }
        if (first >= last)
            return pcm;
        const size_t a = first > 3200 ? first - 3200 : 0, b = std::min (pcm.size(), last + 4800);
        return { pcm.begin() + (long) a, pcm.begin() + (long) b };
    }

    static bool hasHebrew (const std::string& utf8)
    {
        for (size_t i = 0; i + 1 < utf8.size(); ++i)
            if ((unsigned char) utf8[i] == 0xD7 && (unsigned char) utf8[i + 1] >= 0x90 && (unsigned char) utf8[i + 1] <= 0xAA)
                return true;   // U+05D0..U+05EA
        return false;
    }

    // "Tadleek, Tadleek, Tadleek, …": a phrase of up to 6 words said again right after itself is kept once
    std::string dropRepeats (const std::string& text)
    {
        std::vector<std::string> words, keys;
        for (size_t i = 0; i < text.size();)
        {
            const auto a = text.find_first_not_of (" \t\n", i);
            if (a == std::string::npos) break;
            const auto b = text.find_first_of (" \t\n", a);
            words.push_back (text.substr (a, b == std::string::npos ? std::string::npos : b - a));
            i = b == std::string::npos ? text.size() : b;
        }
        auto key = [] (std::string w)
        {
            w.erase (std::remove_if (w.begin(), w.end(), [] (char c) { return c == ',' || c == '.' || c == '!' || c == '?'; }), w.end());
            std::transform (w.begin(), w.end(), w.begin(), [] (char c) { return (char) std::tolower ((unsigned char) c); });
            return w;
        };
        for (const auto& w : words) keys.push_back (key (w));
        bool changed = true;
        while (changed)
        {
            changed = false;
            for (size_t len = 1; len <= 6 && ! changed; ++len)
                for (size_t i = len; i + len <= keys.size() && ! changed; ++i)
                    if (std::equal (keys.begin() + (long) (i - len), keys.begin() + (long) i, keys.begin() + (long) i))
                    {
                        words.erase (words.begin() + (long) i, words.begin() + (long) (i + len));
                        keys.erase (keys.begin() + (long) i, keys.begin() + (long) (i + len));
                        changed = true;
                    }
        }
        // "תגמיר את הבאה סבשלוש. תגמיר את הבאה ס": the text starting over at the end, cut short, is dropped too
        for (size_t i = 2; i < keys.size(); ++i)
        {
            const size_t n = keys.size() - i;
            if (n < 2 || n > i) continue;
            bool same = true;
            for (size_t k = 0; k < n && same; ++k)
                same = k + 1 < n ? keys[i + k] == keys[k] : keys[k].rfind (keys[i + k], 0) == 0;
            if (same) { words.resize (i); keys.resize (i); break; }
        }
        std::string out;
        for (const auto& w : words) out += (out.empty() ? "" : " ") + w;
        while (! out.empty() && (out.back() == ',' || out.back() == ' ')) out.pop_back();
        return out;
    }

    SpeechResult Speech::transcribe (const std::vector<float>& pcmIn, const std::string& prompt, const std::string& lang)
    {
        SpeechResult r;
        if (ctx == nullptr) { r.error = "model not loaded"; return r; }
        const auto t0 = std::chrono::steady_clock::now();

        auto pcm = trimSilence (pcmIn);
        if (pcm.size() < 16000)
            pcm.resize (16000, 0.0f);   // at least a second
        const int frames = std::min (fullWindow, (int) (pcm.size() * framesPerSecond / 16000) + marginFrames);

        if (lang == "he" || lang == "en")
            r.lang = lang;
        else
        {
            fitWindow (frames);
            if (whisper_pcm_to_mel (ctx, pcm.data(), (int) pcm.size(), threads) != 0) { r.error = "mel failed"; return r; }
            std::vector<float> probs ((size_t) whisper_lang_max_id() + 1, 0.0f);
            if (whisper_lang_auto_detect (ctx, 0, threads, probs.data()) < 0) { r.error = "language detection failed"; return r; }
            r.he = probs[(size_t) whisper_lang_id ("he")];
            r.en = probs[(size_t) whisper_lang_id ("en")];
            r.lang = r.he > r.en ? "he" : "en";   // only these two: a short Hebrew request was heard as Arabic otherwise
        }

        // The names prompt (tracks, plug-ins: Latin) only for English. For Hebrew it made short requests come out as
        // Latin letters that sound like the Hebrew ("Tadleek", "DfDachRoot Audio") and repeat (live, 2026-12-09); a
        // few Hebrew words instead keep the script Hebrew, and the names are matched loosely after.
        static const std::string hebrewPrompt = "תשתיק את הקיק. תפתח ערוץ אודיו. תשים רוורב על הבס.";
        auto decode = [&] (const std::string& hint) -> bool
        {
            auto p = baseParams (threads);
            p.language = r.lang.c_str();
            p.audio_ctx = frames;
            audioCtx = frames;
            if (! hint.empty())
                p.initial_prompt = hint.c_str();
            if (whisper_full (ctx, p, pcm.data(), (int) pcm.size()) != 0) return false;
            r.text.clear();
            for (int i = 0; i < whisper_full_n_segments (ctx); ++i)
                r.text += whisper_full_get_segment_text (ctx, i);
            r.text = dropRepeats (r.text);
            return true;
        };
        auto decodeAs = [&] (const std::string& lang) -> bool
        {
            r.lang = lang;
            if (! decode (lang == "en" ? prompt : std::string())) return false;
            return lang != "he" || hasHebrew (r.text) || decode (hebrewPrompt);
        };
        const std::string first = r.lang;
        if (! decodeAs (first)) { r.error = "transcription failed"; return r; }
        // A short request often leaves both languages unlikely (live: "mute the kick" he 0.00 en 0.00, heard as "מוט קיק";
        // "סולו לבס" he 0.02 en 0.24, heard as "SoloLaBass"): then the other language too, and the page keeps the one
        // it understands.
        const bool forced = lang == "he" || lang == "en";
        if (! forced && std::max (r.he, r.en) < 0.3f)
        {
            const auto text = r.text;
            if (decodeAs (first == "he" ? "en" : "he")) { r.alt = r.text; r.altLang = r.lang; }
            r.text = text; r.lang = first;
        }
        r.ok = true;
        r.ms = std::chrono::duration<double, std::milli> (std::chrono::steady_clock::now() - t0).count();
        return r;
    }
}
