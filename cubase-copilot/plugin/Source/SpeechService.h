#pragma once

#include <juce_core/juce_core.h>
#include <functional>

// Voice on this computer for the chat (Speech.h does the recognition). The model is an open whisper model
// (ggml-small-q8_0, 264 MB, MIT), installed by the installer, or fetched by the plug-in in the background when missing, and checked by its SHA-256;
// it stays loaded between requests, and editors (a closed and reopened Copilot window) share it.
namespace copilot
{
    // { ok, ready (model on disk), downloading, progress 0..1, cpu (this CPU can run it), mb }
    juce::var speechStatus();

    // Starts the download; false when one runs already. `progress` and `done` are called on a worker thread.
    bool downloadSpeechModel (std::function<void (double)> progress, std::function<void (bool ok, juce::String error)> done);

    // Blocking: call off the message thread. `pcm16` is base64 of 16 kHz mono 16-bit samples. `lang` "he"/"en" or empty.
    // { ok, text, lang, he, en, ms, error }
    juce::var transcribeSpeech (const juce::String& pcm16, const juce::String& prompt, const juce::String& lang);
}
