#pragma once

#include <juce_core/juce_core.h>

// The sample browser (Daniel, 2026-12-05: "connect to apps like Splice and import external sounds into Cubase").
// Splice, Loopcloud and the like keep what the user downloaded as plain audio files in a folder; Copilot indexes those
// folders, finds sounds by words in their file and folder names (Splice names carry the kind, BPM and key:
// "TL_kick_punchy_128_Am.wav"), and hands the file to Cubase (File > Import > Audio File, or a drag out of the chat).
namespace copilot
{
    // The folders sound apps use by default that exist on this computer, plus the user's own Music folder:
    // [{ app, path }]. Splice: Documents\Splice (its "Splice folder" setting); Loopcloud, ADSR Sample Manager, XO.
    juce::var knownSampleFolders();

    // Audio files under `roots` whose path (relative to its root, lower case) holds every one of `words`; each word may
    // be a list of alternatives "kick|bd". Ranked: words in the file name over words in folder names, then shorter
    // names. The roots' file lists are kept for 10 minutes (a Splice library can hold 100 000 files).
    // { ok, files: [{ path, name, folder, root, size }], scanned, truncated }
    juce::var findSamples (const juce::StringArray& roots, const juce::StringArray& words, int maxResults);

    // Start-menu shortcuts (.lnk) whose name, without spaces and case, holds `want` ("splice" → "Splice.lnk").
    // [{ name, path }]; `dirs` are the Start Menu Programs folders.
    juce::var findAppShortcuts (const juce::Array<juce::File>& dirs, const juce::String& want);
    juce::Array<juce::File> startMenuFolders();

    void forgetSampleIndex();
}
