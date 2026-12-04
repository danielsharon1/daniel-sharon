// Linux/macOS check of PluginCache.cpp against fixtures made from Cubase 11.0.41's real cache files
// (m1/test/fixtures/cubase-settings). Build: plugin/tests/run-plugin-cache-test.sh <path to JUCE>
#include "../Source/PluginCache.h"
#include <iostream>

static int failures = 0;
static void check (bool ok, const juce::String& what) { std::cout << (ok ? "PASS  " : "FAIL  ") << what << "\n"; if (! ok) ++failures; }

int main (int, char** argv)
{
    const juce::File fixtures { juce::String (argv[1]) };
    const auto caches = copilot::readPluginCaches (fixtures.getChildFile ("Cubase 11_64"));
    auto find = [&] (const juce::String& name) { for (const auto& e : caches.plugins) if (e.name == name) return e; return copilot::PluginEntry {}; };
    auto count = [&] (const juce::String& name) { int n = 0; for (const auto& e : caches.plugins) if (e.name == name) ++n; return n; };

    check (caches.sources.size() == 3, "reads the three caches (" + juce::String (caches.sources.size()) + ")");
    check (find ("Serum").format == "VST3" && find ("Serum").instrument, "Serum: VST3 instrument");
    check (count ("ValhallaRoom") == 1 && ! find ("ValhallaRoom").instrument, "ValhallaRoom: one effect although it is in two VST3 folders");
    check (find ("Zebra2").vendor == "u-he", "class vendor empty: the module's vendor");
    check (find ("HALion Sonic SE").instrument && find ("HALion Sonic SE").vendor == "Steinberg Media Technologies", "HALion Sonic SE from the module cache, Steinberg");
    check (count ("HALion Sonic SE Controller") == 0, "controller classes left out");
    check (find ("Metalizer").name == "Metalizer" && find ("Distortion").name == "Distortion", "repeated \"Class 13\" keys read in order (Distortion and Metalizer)");
    check (find ("RoomWorks").subCategories == "Fx|Reverb", "Class 130 after Class 13: RoomWorks");
    check (find ("Sylenth1").format == "VST2" && find ("Sylenth1").instrument && ! find ("Sylenth1").hidden, "Sylenth1: VST2 instrument, listed");
    check (find ("ValhallaRoom_x64").hidden, "ValhallaRoom_x64 hidden: same cid as the VST3");
    check (! find ("Serum_x64").hidden, "Serum_x64 listed: its cid differs from the VST3's");
    check (count ("") == 0, "DLLs that are not plug-ins are skipped");

    const auto v = copilot::pluginCachesToVar (caches);
    const auto json = juce::JSON::toString (v, true);
    check ((bool) v["ok"] && v["instruments"].size() == 5 && v["effects"].size() == 4, "to the page: 5 instruments, 4 effects, hidden ones left out · " + json.substring (0, 160));

    // Key commands (Daniel's Key Commands.xml, probe P41): commands with a key, in their categories.
    const auto kc = copilot::readKeyCommands (fixtures.getChildFile ("Cubase 11_64"));
    const auto findKc = [&] (const juce::String& cat, const juce::String& name) { for (auto& c : *kc["commands"].getArray()) if (c["cat"] == cat && c["name"] == name) return c; return juce::var(); };
    check ((bool) kc["ok"] && kc["commands"].size() > 200, "key commands with a key: " + juce::String (kc["commands"].size()));
    check (findKc ("Transport", "Set Left Locator")["keys"][0] == "Ctrl+Pad1", "Transport > Set Left Locator = Ctrl+Pad1");
    check (findKc ("Window Zones", "Show/Hide Left Zone")["keys"].size() == 2, "two keys for Show/Hide Left Zone");
    check (findKc ("Tool", "Draw Tool")["keys"][0] == "8", "Tool > Draw Tool = 8");

    // Settings folder: the one for this Cubase's major version, 64-bit preferred.
    const auto tmp = juce::File::createTempFile ("steinberg");
    tmp.createDirectory();
    for (auto n : { "Cubase 10.5_64", "Cubase 11", "Cubase 11_64", "Cubase 12_64", "Nuendo 12_64" })
        tmp.getChildFile (n).createDirectory();
    check (copilot::cubaseSettingsFolder (tmp, "11.0.41").getFileName() == "Cubase 11_64", "settings folder for 11.0.41: Cubase 11_64");
    check (copilot::cubaseSettingsFolder (tmp, "12.0.70").getFileName() == "Cubase 12_64", "settings folder for 12.0.70: Cubase 12_64");
    tmp.deleteRecursively();

    std::cout << (failures ? "\nFAILED " : "\nall passed ") << failures << "\n";
    return failures ? 1 : 0;
}
