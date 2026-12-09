// Measures copilot::Speech on WAV files (16 kHz mono 16-bit): speech_bench MODEL [PROMPT=...] FILE...
// The expected language is the first two letters of each file's folder name (he_il/…, en_us/…).
#include "../Source/Speech.h"
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>

static std::vector<float> readWav (const char* path)
{
    std::vector<float> out;
    if (FILE* f = std::fopen (path, "rb"))
    {
        // skip RIFF/WAVE, then chunks until "data" (ffmpeg writes a LIST chunk first)
        char id[4]; unsigned size = 0;
        std::fseek (f, 12, SEEK_SET);
        while (std::fread (id, 1, 4, f) == 4 && std::fread (&size, 4, 1, f) == 1 && std::string (id, 4) != "data")
            std::fseek (f, (long) size, SEEK_CUR);
        short s;
        for (unsigned i = 0; i < size / 2 && std::fread (&s, 2, 1, f) == 1; ++i) out.push_back (s / 32768.0f);
        std::fclose (f);
    }
    return out;
}

int main (int argc, char** argv)
{
    copilot::Speech speech (argv[1], 4);
    if (! speech.loaded()) { std::printf ("model failed to load\n"); return 1; }
    const char* prompt = std::getenv ("PROMPT");
    int ok = 0, n = 0; double total = 0;
    for (int i = 2; i < argc; ++i)
    {
        const std::string path = argv[i];
        const auto slash = path.find_last_of ('/'), dir = path.find_last_of ('/', slash - 1);
        const std::string want = path.substr (dir + 1, 2);
        const auto r = speech.transcribe (readWav (argv[i]), prompt ? prompt : "");
        ++n; ok += r.lang == want; total += r.ms;
        std::printf ("%s→%s he=%.2f en=%.2f %4.0f ms  %s\n", want.c_str(), r.lang.c_str(), r.he, r.en, r.ms, r.ok ? r.text.c_str() : r.error.c_str());
    }
    std::printf ("== language %d/%d, average %.0f ms\n", ok, n, total / n);
    return ok == n ? 0 : 2;
}
