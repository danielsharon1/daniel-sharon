#pragma once

#include <juce_core/juce_core.h>

// The plug-ins Cubase knows on this computer, read (never written) from Cubase's own caches in its settings folder
// (docs/qa/M1-plugin-inventory.md, m1/tools/inventory.ps1):
//   "<edition> VST3 Cache\vst3plugins.xml"  every VST3 in the VST3 folders
//   "<edition> Module Cache.xml"            Steinberg's built-in VST3 set (class vendor "" = the module's vendor)
//   "Vst2xPlugin Infos <app>.xml"           VST2; DLLs that aren't plug-ins have an empty info
// Only "Audio Module Class" entries count. A VST2 whose cid equals a VST3's cid is the same product, and Cubase
// hides it in its plug-in selectors.
namespace copilot
{
    struct PluginEntry
    {
        juce::String name, vendor, format, subCategories, cid;
        bool instrument = false, hidden = false;
    };

    struct PluginCaches
    {
        juce::Array<PluginEntry> plugins;
        juce::StringArray sources;   // the cache files that were read
    };

    // The Cubase settings folder under %APPDATA%\Steinberg for this Cubase ("Cubase 11_64" for 11.x).
    juce::File cubaseSettingsFolder (const juce::File& steinbergFolder, const juce::String& hostVersion);

    PluginCaches readPluginCaches (const juce::File& settingsFolder);

    // { ok, sources, instruments: [{ name, vendor, format, sub }], effects: [...] }, hidden ones left out.
    juce::var pluginCachesToVar (const PluginCaches&);

    // Cubase's key commands as set on this computer, read (never written) from "Key Commands.xml" in the settings
    // folder (probe P41: every command is listed; Key holds its key or keys). Only commands that have a key:
    // { ok, commands: [{ cat, name, keys: ["Ctrl+Pad1", ...] }] }.
    juce::var readKeyCommands (const juce::File& settingsFolder);
}
