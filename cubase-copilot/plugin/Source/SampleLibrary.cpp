#include "SampleLibrary.h"

#include <map>
#include <mutex>

namespace copilot
{
namespace
{
    const char* const audioPattern = "*.wav;*.aif;*.aiff;*.mp3;*.flac;*.ogg;*.rex;*.rx2";
    constexpr int maxFilesPerRoot = 400000;
    constexpr double indexLifeMs = 10 * 60 * 1000;

    struct Entry { juce::String path, rel; juce::int64 size = 0; };
    struct Index { std::vector<Entry> files; double builtAt = 0; bool truncated = false; };

    std::mutex indexLock;
    std::map<juce::String, Index> indexes;   // by root path

    const Index& indexOf (const juce::File& root)
    {
        auto& ix = indexes[root.getFullPathName()];
        const auto now = juce::Time::getMillisecondCounterHiRes();
        if (ix.builtAt > 0 && now - ix.builtAt < indexLifeMs)
            return ix;
        ix = {};
        for (const auto& f : juce::RangedDirectoryIterator (root, true, audioPattern, juce::File::findFiles))
        {
            if ((int) ix.files.size() >= maxFilesPerRoot) { ix.truncated = true; break; }
            const auto file = f.getFile();
            ix.files.push_back ({ file.getFullPathName(), file.getRelativePathFrom (root).toLowerCase().replaceCharacter ('\\', '/'), f.getFileSize() });
        }
        ix.builtAt = now;
        return ix;
    }

    juce::var folderVar (const juce::String& app, const juce::File& f)
    {
        auto* o = new juce::DynamicObject();
        o->setProperty ("app", app);
        o->setProperty ("path", f.getFullPathName());
        return juce::var (o);
    }
}

juce::var knownSampleFolders()
{
    const auto docs = juce::File::getSpecialLocation (juce::File::userDocumentsDirectory);
    const auto home = juce::File::getSpecialLocation (juce::File::userHomeDirectory);
    const auto music = juce::File::getSpecialLocation (juce::File::userMusicDirectory);
    const std::pair<const char*, juce::File> candidates[] = {
        { "Splice", docs.getChildFile ("Splice") },
        { "Splice", home.getChildFile ("Splice") },
        { "Splice", music.getChildFile ("Splice") },
        { "Loopcloud", docs.getChildFile ("Loopcloud") },
        { "Loopcloud", music.getChildFile ("Loopcloud") },
        { "ADSR Sample Manager", docs.getChildFile ("ADSR Sample Manager") },
        { "XO", docs.getChildFile ("XO") },
        { "Music", music },
    };
    juce::Array<juce::var> out;
    juce::StringArray seen;
    for (const auto& [app, dir] : candidates)
        if (dir.isDirectory() && ! seen.contains (dir.getFullPathName()))
        {
            seen.add (dir.getFullPathName());
            out.add (folderVar (app, dir));
        }
    return out;
}

juce::var findSamples (const juce::StringArray& roots, const juce::StringArray& words, int maxResults)
{
    struct Hit { const Entry* e; juce::String root; double score; };
    std::vector<Hit> hits;
    int scanned = 0;
    bool truncated = false;

    std::vector<juce::StringArray> alts;
    for (const auto& w : words)
    {
        juce::StringArray a;
        a.addTokens (w.toLowerCase(), "|", {});
        a.removeEmptyStrings();
        if (! a.isEmpty())
            alts.push_back (a);
    }

    std::lock_guard<std::mutex> guard (indexLock);
    for (const auto& r : roots)
    {
        const juce::File root (r);
        if (! root.isDirectory())
            continue;
        const auto& ix = indexOf (root);
        scanned += (int) ix.files.size();
        truncated = truncated || ix.truncated;
        for (const auto& e : ix.files)
        {
            const auto name = e.rel.fromLastOccurrenceOf ("/", false, false);
            double score = 0;
            bool all = true;
            for (const auto& a : alts)
            {
                double best = -1;
                for (const auto& w : a)
                    if (name.contains (w)) best = juce::jmax (best, 2.0);
                    else if (e.rel.contains (w)) best = juce::jmax (best, 1.0);
                if (best < 0) { all = false; break; }
                score += best;
            }
            // a whole song's stem (90 MB "01 Kick.wav", live run 58) ranks below the one-shots and loops of the same name
            if (all)
                hits.push_back ({ &e, root.getFullPathName(), score - name.length() / 1000.0 - (e.size > 8 * 1024 * 1024 ? 1.5 : 0.0) });
        }
    }
    std::stable_sort (hits.begin(), hits.end(), [] (const Hit& a, const Hit& b) { return a.score > b.score; });

    juce::Array<juce::var> files;
    for (const auto& h : hits)
    {
        if (files.size() >= juce::jmax (1, maxResults))
            break;
        const juce::File f (h.e->path);
        auto* o = new juce::DynamicObject();
        o->setProperty ("path", h.e->path);
        o->setProperty ("name", f.getFileName());
        o->setProperty ("folder", f.getParentDirectory().getFileName());
        o->setProperty ("root", h.root);
        o->setProperty ("size", (juce::int64) h.e->size);
        files.add (juce::var (o));
    }
    auto* result = new juce::DynamicObject();
    result->setProperty ("ok", true);
    result->setProperty ("files", files);
    result->setProperty ("matches", (int) hits.size());
    result->setProperty ("scanned", scanned);
    result->setProperty ("truncated", truncated);
    return juce::var (result);
}

juce::Array<juce::File> startMenuFolders()
{
    juce::Array<juce::File> dirs;
    for (const auto* env : { "APPDATA", "ProgramData" })
    {
        const auto base = juce::SystemStats::getEnvironmentVariable (env, {});
        if (base.isNotEmpty())
            dirs.add (juce::File (base).getChildFile ("Microsoft").getChildFile ("Windows").getChildFile ("Start Menu").getChildFile ("Programs"));
    }
    return dirs;
}

static bool isSystemShortcut (const juce::File& lnk)
{
    const auto path = lnk.getFullPathName().toLowerCase();
    for (const auto* dir : { "\\windows powershell\\", "\\system tools\\", "\\administrative tools\\", "\\windows tools\\",
                             "\\windows system\\", "\\accessibility\\", "\\accessories\\", "\\windows terminal" })
        if (path.contains (dir))
            return true;
    const auto flat = lnk.getFileNameWithoutExtension().toLowerCase().removeCharacters (" -_.");
    for (const auto* word : { "powershell", "commandprompt", "cmd", "terminal", "regedit", "registry", "run", "wscript", "cscript",
                              "mshta", "taskscheduler", "computermanagement", "services", "policy", "controlpanel", "bash", "wsl" })
        if (flat == word || flat.startsWith (word))
            return true;
    return false;
}

juce::var findAppShortcuts (const juce::Array<juce::File>& dirs, const juce::String& want)
{
    const auto key = want.toLowerCase().removeCharacters (" -_.");
    juce::Array<juce::var> out;
    if (key.length() < 3)
        return out;
    for (const auto& dir : dirs)
    {
        if (! dir.isDirectory())
            continue;
        for (const auto& f : juce::RangedDirectoryIterator (dir, true, "*.lnk", juce::File::findFiles))
        {
            const auto name = f.getFile().getFileNameWithoutExtension();
            const auto flat = name.toLowerCase().removeCharacters (" -_.");
            // the app itself, not its uninstaller or help; never a shell or a system tool, whatever the page asks for
            // (security review 2026-12-09: a name injected into the page could otherwise start PowerShell)
            if (flat.contains (key) && ! flat.contains ("uninstall") && ! flat.contains ("help") && ! flat.contains ("readme")
                && ! isSystemShortcut (f.getFile()))
            {
                auto* o = new juce::DynamicObject();
                o->setProperty ("name", name);
                o->setProperty ("path", f.getFile().getFullPathName());
                out.add (juce::var (o));
            }
        }
    }
    return out;
}

void forgetSampleIndex()
{
    std::lock_guard<std::mutex> guard (indexLock);
    indexes.clear();
}
}
