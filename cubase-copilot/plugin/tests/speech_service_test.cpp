// SpeechService against the real model: status, then a Hebrew and an English recording (16 kHz mono 16-bit WAV),
// sent the way the page sends them (base64). Usage: speech_service_test HE.wav EN.wav
// Needs the model in its place (run-speech-test.sh links it there).
#include "../Source/SpeechService.h"
#include "../Source/Speech.h"
#include <atomic>
#include <cstdio>
#include <cstdlib>

static int failures = 0;
static void check (bool ok, const char* what) { std::printf ("%s  %s\n", ok ? "PASS" : "FAIL", what); failures += ok ? 0 : 1; }

static juce::String wavAsBase64 (const char* path)
{
    juce::MemoryBlock all;
    juce::File (path).loadFileAsData (all);
    const auto* d = static_cast<const char*> (all.getData());
    // chunks after "RIFF....WAVE" until "data"
    for (size_t i = 12; i + 8 <= all.getSize(); )
    {
        const auto size = (size_t) juce::ByteOrder::littleEndianInt (d + i + 4);
        if (juce::String (d + i, 4) == "data")
            return juce::Base64::toBase64 (d + i + 8, juce::jmin (size, all.getSize() - i - 8));
        i += 8 + size;
    }
    return {};
}

int main (int argc, char** argv)
{
    if (argc < 3) { std::printf ("usage: speech_service_test HE.wav EN.wav\n"); return 2; }
    // whisper's loops on short audio, seen live: "Tadleek, Tadleek, Tadleek, …"
    check (copilot::dropRepeats ("Tadleek, Tadleek, Tadleek, Tadleek,") == "Tadleek", "a repeated word is kept once");
    check (copilot::dropRepeats ("Open Audio Track Open Audio Track") == "Open Audio Track", "a repeated phrase is kept once");
    check (copilot::dropRepeats ("תשתיק את הקיק") == "תשתיק את הקיק", "a request without repeats stays as it is");
    check (copilot::dropRepeats ("תגמיר את הבאה סבשלוש. תגמיר את הבאה ס") == "תגמיר את הבאה סבשלוש.", "a repeat cut short at the end is dropped");
    check (copilot::dropRepeats ("תנגן את הקיק ואת הבס") == "תנגן את הקיק ואת הבס", "words used twice apart stay");
    if (std::getenv ("DOWNLOAD") != nullptr)
    {
        // the one-time download, from Hugging Face, checked by SHA-256 (DOWNLOAD=1, with no model in place)
        check (! (bool) copilot::speechStatus()["ready"], "no model before the download");
        std::atomic<int> state { 0 }; std::atomic<double> last { 0 }; juce::String err;
        const bool started = copilot::downloadSpeechModel ([&] (double p) { last = p; }, [&] (bool ok, juce::String e) { err = e; state = ok ? 1 : 2; });
        check (started && ! copilot::downloadSpeechModel ([] (double) {}, [] (bool, juce::String) {}), "one download at a time");
        while (state == 0) juce::Thread::sleep (200);
        check (state == 1 && last > 0.99, ("download: " + (err.isEmpty() ? juce::String ("ok") : err)).toRawUTF8());
    }
    const auto st = copilot::speechStatus();
    check ((bool) st["ready"] && (bool) st["cpu"], ("status " + juce::JSON::toString (st, true)).toRawUTF8());

    for (auto [path, want] : { std::pair<const char*, const char*> { argv[1], "he" }, { argv[2], "en" } })
    {
        const auto r = copilot::transcribeSpeech (wavAsBase64 (path), "Kick, Bass, Serum, רוורב", "");
        std::printf ("    %s %.0f ms: %s\n", r["lang"].toString().toRawUTF8(), (double) r["ms"], r["text"].toString().toRawUTF8());
        check ((bool) r["ok"] && r["lang"].toString() == want && r["text"].toString().isNotEmpty(), (juce::String ("detected ") + want).toRawUTF8());
    }
    // the user's own choice skips detection
    const auto forced = copilot::transcribeSpeech (wavAsBase64 (argv[2]), "", "he");
    check (forced["lang"].toString() == "he", "a given language is used as is");
    const auto bad = copilot::transcribeSpeech ("!!!", "", "");
    check (! (bool) bad["ok"], "bad audio is refused");
    std::printf ("%d failed\n", failures);
    return failures == 0 ? 0 : 1;
}
