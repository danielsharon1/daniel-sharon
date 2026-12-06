// Linux/macOS check of SampleLibrary.cpp on a made-up Splice-like folder. Build: run-sample-library-test.sh <JUCE>
#include "../Source/SampleLibrary.h"
#include <iostream>
#include <vector>

static int failures = 0;
static void check (bool ok, const juce::String& what) { std::cout << (ok ? "PASS  " : "FAIL  ") << what << "\n"; if (! ok) ++failures; }

int main()
{
    const auto tmp = juce::File::createTempFile ("splice");
    tmp.createDirectory();
    const auto root = tmp.getChildFile ("Splice").getChildFile ("sounds").getChildFile ("packs");
    for (const auto* p : { "Tech House Essentials/drums/one_shots/TH_kick_punchy_C.wav", "Tech House Essentials/drums/loops/TH_128_drum_loop_full.wav",
                           "Psy Trance Kit/kicks/PSY_Kick_Rolling_145_F.wav", "Psy Trance Kit/bass/PSY_145_bass_loop_F.wav",
                           "Vocals/VOX_hey_shout.aif", "readme.txt", "Psy Trance Kit/fx/riser_white_noise.mp3" })
    {
        const auto f = root.getChildFile (p);
        f.getParentDirectory().createDirectory();
        f.replaceWithText ("x");
    }
    const juce::StringArray roots { tmp.getChildFile ("Splice").getFullPathName() };

    auto names = [] (const juce::var& r) { juce::StringArray s; for (const auto& f : *r["files"].getArray()) s.add (f["name"].toString()); return s; };
    auto r = copilot::findSamples (roots, { "kick" }, 10);
    check (r["ok"] && names (r).size() == 2, "two kicks (" + names (r).joinIntoString (", ") + ")");
    check ((int) r["scanned"] == 6, "six audio files indexed, the .txt left out (" + r["scanned"].toString() + ")");
    r = copilot::findSamples (roots, { "kick", "145" }, 10);
    check (names (r) == juce::StringArray { "PSY_Kick_Rolling_145_F.wav" }, "kick 145: the psy kick");
    r = copilot::findSamples (roots, { "loop|loops" }, 10);
    check (names (r).size() == 2 && names (r)[0] == "TH_128_drum_loop_full.wav" || names (r)[0] == "PSY_145_bass_loop_F.wav", "loops by name first");
    r = copilot::findSamples (roots, { "drums", "loop" }, 10);
    check (names (r) == juce::StringArray { "TH_128_drum_loop_full.wav" }, "a folder word (drums) and a name word (loop)");
    r = copilot::findSamples (roots, { "vox|vocal" }, 10);
    check (names (r) == juce::StringArray { "VOX_hey_shout.aif" }, "alternatives vox|vocal");
    r = copilot::findSamples (roots, { "riser" }, 10);
    check (r["files"][0]["folder"].toString() == "fx", "folder of a hit");
    r = copilot::findSamples (roots, { "snare" }, 10);
    check (names (r).isEmpty(), "nothing for snare");
    r = copilot::findSamples ({ tmp.getChildFile ("nope").getFullPathName() }, { "kick" }, 10);
    check (r["ok"] && names (r).isEmpty(), "a missing root is skipped");

    // a whole song's stem (10 MB) ranks below a one-shot of the same word (live run 58: "01 Kick.wav", 90 MB, came first)
    {
        const auto stems = tmp.getChildFile ("Music").getChildFile ("Song");
        stems.createDirectory();
        stems.getChildFile ("Kick.wav").replaceWithData (std::vector<char> (10 * 1024 * 1024).data(), 10 * 1024 * 1024);
        stems.getChildFile ("Kicks_10.wav").replaceWithText ("x");
        const auto r2 = copilot::findSamples ({ tmp.getChildFile ("Music").getFullPathName() }, { "kick" }, 10);
        check (names (r2) == juce::StringArray { "Kicks_10.wav", "Kick.wav" }, "a one-shot before a 10 MB stem (" + names (r2).joinIntoString (", ") + ")");
    }

    const auto sm = tmp.getChildFile ("Start Menu");
    for (const auto* p : { "Splice/Splice.lnk", "Splice/Uninstall Splice.lnk", "Loopcloud.lnk", "Cubase 11/Cubase 11.lnk" })
    { const auto f = sm.getChildFile (p); f.getParentDirectory().createDirectory(); f.replaceWithText ("x"); }
    auto apps = copilot::findAppShortcuts ({ sm }, "splice");
    check (apps.size() == 1 && apps[0]["name"].toString() == "Splice", "Splice shortcut, not its uninstaller");
    apps = copilot::findAppShortcuts ({ sm }, "loop cloud");
    check (apps.size() == 1, "Loopcloud by 'loop cloud'");
    check (copilot::findAppShortcuts ({ sm }, "x").size() == 0, "too short a name finds nothing");

    tmp.deleteRecursively();
    std::cout << (failures ? "FAILED " : "all passed ") << failures << "\n";
    return failures;
}
