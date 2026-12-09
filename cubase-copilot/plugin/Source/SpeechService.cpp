#include "SpeechService.h"
#include "Speech.h"

#include <juce_cryptography/juce_cryptography.h>
#include <atomic>
#include <memory>
#include <mutex>
#include <thread>

namespace copilot
{
    static const char* const modelName = "ggml-small-q8_0.bin";
    static const char* const modelUrl = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q8_0.bin";
    static const char* const modelSha256 = "49c8fb02b65e6049d5fa6c04f81f53b867b5ec9540406812c643f177317f779f";
    static constexpr juce::int64 modelBytes = 264464607;

    static juce::File modelFile()
    {
        return juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory)
                   .getChildFile ("CubaseCopilot").getChildFile ("models").getChildFile (modelName);
    }

    // The plug-in builds whisper for AVX2 + FMA (any PC since about 2014); an older CPU would crash inside Cubase.
    static bool cpuCanRun() { return juce::SystemStats::hasAVX2() && juce::SystemStats::hasFMA3(); }

    static std::atomic<bool> downloading { false };
    static std::atomic<double> downloaded { 0.0 };

    juce::var speechStatus()
    {
        auto* o = new juce::DynamicObject();
        const auto f = modelFile();
        o->setProperty ("ok", true);
        o->setProperty ("ready", f.existsAsFile() && f.getSize() == modelBytes);
        o->setProperty ("downloading", downloading.load());
        o->setProperty ("progress", downloaded.load());
        o->setProperty ("cpu", cpuCanRun());
        o->setProperty ("mb", (int) (modelBytes / 1000000));
        return juce::var (o);
    }

    bool downloadSpeechModel (std::function<void (double)> progress, std::function<void (bool, juce::String)> done)
    {
        if (downloading.exchange (true))
            return false;
        std::thread ([progress, done]
        {
            const auto target = modelFile(), part = target.withFileExtension (".part");
            target.getParentDirectory().createDirectory();
            juce::String error;
            {
                auto in = juce::URL (modelUrl).createInputStream (juce::URL::InputStreamOptions (juce::URL::ParameterHandling::inAddress)
                                                                      .withConnectionTimeoutMs (20000).withNumRedirectsToFollow (5));
                part.deleteFile();
                juce::FileOutputStream out (part);
                if (in == nullptr) error = "no connection to huggingface.co";
                else if (! out.openedOk()) error = "cannot write " + part.getFullPathName();
                else
                {
                    juce::HeapBlock<char> buf (1 << 16);
                    juce::int64 got = 0; double shown = 0;
                    for (int n; (n = in->read (buf, 1 << 16)) > 0; )
                    {
                        out.write (buf, (size_t) n); got += n;
                        downloaded = (double) got / (double) modelBytes;
                        if (downloaded - shown >= 0.01) { shown = downloaded; progress (shown); }
                    }
                    out.flush();
                    if (got != modelBytes) error = "download stopped at " + juce::String (got / 1000000) + " MB";
                }
            }
            if (error.isEmpty() && juce::SHA256 (part).toHexString() != modelSha256)
                error = "the downloaded file is not the expected model (checksum)";
            if (error.isEmpty() && ! part.moveFileTo (target))
                error = "cannot move the model into " + target.getParentDirectory().getFullPathName();
            if (error.isNotEmpty())
                part.deleteFile();
            downloading = false;
            done (error.isEmpty(), error);
        }).detach();
        return true;
    }

    juce::var transcribeSpeech (const juce::String& pcm16, const juce::String& prompt, const juce::String& lang)
    {
        auto* o = new juce::DynamicObject();
        juce::var result (o);
        static std::mutex lock;   // one request at a time; the model is loaded once and kept
        // never destroyed: on Cubase's exit a transcription may still run on its thread, and a static destructor
        // freeing the model under it would crash Cubase (the OS frees the memory anyway)
        static Speech* speech = nullptr;
        const std::lock_guard<std::mutex> guard (lock);

        if (! cpuCanRun()) { o->setProperty ("error", "cpu"); return result; }
        const auto f = modelFile();
        if (! f.existsAsFile()) { o->setProperty ("error", "no model"); return result; }
        if (speech == nullptr)
        {
            const int threads = juce::jlimit (1, 8, juce::SystemStats::getNumCpus() - 1);
            speech = new Speech (f.getFullPathName().toStdString(), threads);
            if (! speech->loaded()) { delete speech; speech = nullptr; o->setProperty ("error", "model failed to load"); return result; }
        }

        juce::MemoryOutputStream raw;
        if (! juce::Base64::convertFromBase64 (raw, pcm16)) { o->setProperty ("error", "bad audio"); return result; }
        const auto* s = static_cast<const juce::int16*> (raw.getData());
        std::vector<float> pcm (raw.getDataSize() / 2);
        for (size_t i = 0; i < pcm.size(); ++i)
            pcm[i] = (float) s[i] / 32768.0f;   // little-endian, as the page writes it

        const auto r = speech->transcribe (pcm, prompt.toStdString(), lang.toStdString());
        o->setProperty ("ok", r.ok);
        o->setProperty ("text", juce::String::fromUTF8 (r.text.c_str()));
        o->setProperty ("lang", juce::String (r.lang));
        o->setProperty ("he", r.he);
        o->setProperty ("en", r.en);
        if (! r.altLang.empty())
        {
            o->setProperty ("alt", juce::String::fromUTF8 (r.alt.c_str()));
            o->setProperty ("altLang", juce::String (r.altLang));
        }
        o->setProperty ("ms", r.ms);
        if (! r.ok) o->setProperty ("error", juce::String (r.error));
        return result;
    }
}
