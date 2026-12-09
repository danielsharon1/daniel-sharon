#pragma once

#include <string>
#include <vector>

struct whisper_context;

// Speech to text on this computer (Daniel, 2026-12-08: "it should understand by itself whether I speak Hebrew or English",
// and no paid services). whisper.cpp (MIT) with an open multilingual model; the language is chosen between Hebrew and
// English only, from the speech itself, then the request is transcribed in that language. No JUCE here, so the test
// in plugin/tests builds it alone.
namespace copilot
{
    // a phrase repeated right after itself, kept once (whisper's loops on short audio); exposed for the native tests
    std::string dropRepeats (const std::string& text);

    struct SpeechResult
    {
        bool ok = false;
        std::string text;           // UTF-8, trimmed
        std::string lang;           // "he" or "en"
        float he = 0, en = 0;       // the model's probabilities for the two languages
        std::string alt, altLang;   // when the language was unclear: the same audio in the other language, for the page to pick
        double ms = 0;              // time spent, model already loaded
        std::string error;
    };

    class Speech
    {
    public:
        explicit Speech (const std::string& modelPath, int threads = 4);
        ~Speech();
        Speech (const Speech&) = delete;
        Speech& operator= (const Speech&) = delete;

        bool loaded() const { return ctx != nullptr; }

        // 16 kHz mono samples in [-1, 1]. `prompt` biases English toward this project's names (tracks, plug-ins);
        // `lang` "he" or "en" skips detection (used by the native tests), empty detects it.
        SpeechResult transcribe (const std::vector<float>& pcm, const std::string& prompt = {}, const std::string& lang = {});

    private:
        whisper_context* ctx = nullptr;
        int threads;
        int audioCtx = 0;   // the encoder's window last set, in 20 ms frames
        void fitWindow (int frames);
    };
}
