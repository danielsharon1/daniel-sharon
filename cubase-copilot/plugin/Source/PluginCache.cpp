#include "PluginCache.h"

namespace copilot
{
namespace
{
    bool isInstrument (const juce::String& sub) { return sub.startsWithIgnoreCase ("Instrument"); }

    juce::File firstChild (const juce::File& folder, const juce::String& pattern, int type)
    {
        auto found = folder.findChildFiles (type, false, pattern);
        found.sort();
        return found.isEmpty() ? juce::File() : found.getFirst();
    }

    // vst3plugins.xml: <plugins><plugin><path/><vendor/>…<class><cid/><category/><name/><subCategories/><vendor/>…
    void readVst3Cache (const juce::XmlElement& root, juce::Array<PluginEntry>& out)
    {
        for (auto* plugin : root.getChildIterator())
        {
            const auto moduleVendor = plugin->getChildElementAllSubText ("vendor", {});
            for (auto* cls : plugin->getChildWithTagNameIterator ("class"))
            {
                if (cls->getChildElementAllSubText ("category", {}) != "Audio Module Class")
                    continue;
                PluginEntry e;
                e.name = cls->getChildElementAllSubText ("name", {}).trim();
                e.vendor = cls->getChildElementAllSubText ("vendor", {}).trim();
                if (e.vendor.isEmpty()) e.vendor = moduleVendor;
                e.subCategories = cls->getChildElementAllSubText ("subCategories", {});
                e.cid = cls->getChildElementAllSubText ("cid", {}).toUpperCase();
                e.format = "VST3";
                e.instrument = isInstrument (e.subCategories);
                if (e.name.isNotEmpty())
                    out.add (e);
            }
        }
    }

    // Module Cache: <ModuleManager><list name="Entries"><item><member name="Values"> with flat values
    // "Class NN - Field". One key can repeat inside an item ("Class 13" twice in the Cubase plug-in set), so the
    // values are read in order: each "- CID" starts a new class.
    void readModuleCache (const juce::XmlElement& root, juce::Array<PluginEntry>& out)
    {
        auto* list = root.getChildByAttribute ("name", "Entries");
        if (list == nullptr)
            return;
        for (auto* item : list->getChildIterator())
        {
            auto* values = item->getChildByAttribute ("name", "Values");
            if (values == nullptr)
                continue;
            juce::String moduleVendor;
            for (auto* v : values->getChildIterator())
                if (v->getStringAttribute ("name") == "Vendor")
                    moduleVendor = v->getStringAttribute ("value");

            juce::Array<juce::StringPairArray> classes;
            for (auto* v : values->getChildIterator())
            {
                const auto key = v->getStringAttribute ("name");
                if (! key.startsWith ("Class "))
                    continue;
                const auto field = key.fromFirstOccurrenceOf (" - ", false, false);
                if (field == "CID" || classes.isEmpty())
                    classes.add ({});
                classes.getReference (classes.size() - 1).set (field, v->getStringAttribute ("value"));
            }
            for (const auto& c : classes)
            {
                if (c["Category"] != "Audio Module Class" || c["Name"].isEmpty())
                    continue;
                PluginEntry e;
                e.name = c["Name"].trim();
                e.vendor = c["Vendor"].isNotEmpty() ? c["Vendor"] : moduleVendor;
                e.subCategories = c["SubCategories"];
                e.cid = c["CID"].toUpperCase();
                e.format = "VST3";
                e.instrument = isInstrument (e.subCategories);
                out.add (e);
            }
        }
    }

    // Vst2xPlugin Infos: <Vst2xPlugins><list name="Entries"><item><member name="Values"><member name="Vst2xPlugInfo">
    // <string name="subCategory|cid|name|vendor" value=…/>. Items with an empty info are DLLs that aren't plug-ins.
    void readVst2Infos (const juce::XmlElement& root, juce::Array<PluginEntry>& out)
    {
        auto* list = root.getChildByAttribute ("name", "Entries");
        if (list == nullptr)
            return;
        for (auto* item : list->getChildIterator())
        {
            auto* values = item->getChildByAttribute ("name", "Values");
            auto* info = values != nullptr ? values->getChildByAttribute ("name", "Vst2xPlugInfo") : nullptr;
            if (info == nullptr)
                continue;
            juce::StringPairArray f;
            for (auto* v : info->getChildIterator())
                f.set (v->getStringAttribute ("name"), v->getStringAttribute ("value"));
            if (f["name"].trim().isEmpty())
                continue;
            PluginEntry e;
            e.name = f["name"].trim();
            e.vendor = f["vendor"];
            e.subCategories = f["subCategory"];
            e.cid = f["cid"].toUpperCase();
            e.format = "VST2";
            e.instrument = isInstrument (e.subCategories);
            out.add (e);
        }
    }

    std::unique_ptr<juce::XmlElement> parse (const juce::File& file)
    {
        if (! file.existsAsFile())
            return {};
        juce::XmlDocument doc (file);
        return doc.getDocumentElement();
    }
}

juce::File cubaseSettingsFolder (const juce::File& steinbergFolder, const juce::String& hostVersion)
{
    // "Cubase 11_64" for Cubase 11.x; otherwise the most recently used Cubase folder.
    const auto major = hostVersion.upToFirstOccurrenceOf (".", false, false);
    auto rank = [&] (const juce::File& d)
    {
        const auto n = d.getFileName();
        return (major.isNotEmpty() && n.startsWithIgnoreCase ("Cubase " + major) ? 4 : 0) + (n.endsWith ("_64") ? 2 : 0);
    };
    juce::File best;
    for (const auto& dir : steinbergFolder.findChildFiles (juce::File::findDirectories, false, "Cubase*"))
        if (best == juce::File() || rank (dir) > rank (best)
            || (rank (dir) == rank (best) && dir.getLastModificationTime() > best.getLastModificationTime()))
            best = dir;
    return best;
}

PluginCaches readPluginCaches (const juce::File& folder)
{
    PluginCaches result;
    juce::Array<PluginEntry> vst3, vst2;

    const auto cacheDir = firstChild (folder, "*VST3 Cache", juce::File::findDirectories);
    const auto vst3File = cacheDir.getChildFile ("vst3plugins.xml");
    if (auto xml = parse (vst3File)) { readVst3Cache (*xml, vst3); result.sources.add (vst3File.getFullPathName()); }

    const auto moduleFile = firstChild (folder, "*Module Cache.xml", juce::File::findFiles);
    if (auto xml = parse (moduleFile)) { readModuleCache (*xml, vst3); result.sources.add (moduleFile.getFullPathName()); }

    const auto vst2File = firstChild (folder, "Vst2xPlugin Infos*.xml", juce::File::findFiles);
    if (auto xml = parse (vst2File)) { readVst2Infos (*xml, vst2); result.sources.add (vst2File.getFullPathName()); }

    // A VST3 can be in both VST3 caches, and in two folders (ValhallaRoom): one entry per cid.
    juce::StringArray cids;
    for (const auto& e : vst3)
        if (e.cid.isEmpty() || ! cids.contains (e.cid))
        {
            cids.add (e.cid);
            result.plugins.add (e);
        }
    for (auto e : vst2)
    {
        e.hidden = e.cid.isNotEmpty() && cids.contains (e.cid);
        result.plugins.add (e);
    }
    return result;
}

juce::var readKeyCommands (const juce::File& folder)
{
    auto* r = new juce::DynamicObject();
    juce::Array<juce::var> commands;
    const auto file = folder.getChildFile ("Key Commands.xml");
    if (auto xml = parse (file))
        if (auto* cats = xml->getChildByAttribute ("name", "Categories"))
            for (auto* cat : cats->getChildIterator())
            {
                juce::String catName;
                for (auto* v : cat->getChildIterator())
                    if (v->getStringAttribute ("name") == "Name") catName = v->getStringAttribute ("value");
                auto* list = cat->getChildByAttribute ("name", "Commands");
                if (list == nullptr)
                    continue;
                for (auto* cmd : list->getChildIterator())
                {
                    juce::String name;
                    juce::Array<juce::var> keys;
                    for (auto* v : cmd->getChildIterator())
                    {
                        const auto field = v->getStringAttribute ("name");
                        if (field == "Name") name = v->getStringAttribute ("value");
                        else if (field == "Key" && v->hasAttribute ("value")) keys.add (v->getStringAttribute ("value"));
                        else if (field == "Key") for (auto* k : v->getChildIterator()) keys.add (k->getStringAttribute ("value"));
                    }
                    if (name.isEmpty() || keys.isEmpty())
                        continue;
                    auto* o = new juce::DynamicObject();
                    o->setProperty ("cat", catName);
                    o->setProperty ("name", name);
                    o->setProperty ("keys", keys);
                    commands.add (juce::var (o));
                }
            }
    r->setProperty ("ok", ! commands.isEmpty());
    r->setProperty ("commands", commands);
    return juce::var (r);
}

juce::var pluginCachesToVar (const PluginCaches& caches)
{
    juce::Array<juce::var> instruments, effects, sources;
    for (const auto& e : caches.plugins)
    {
        if (e.hidden)
            continue;
        auto* o = new juce::DynamicObject();
        o->setProperty ("name", e.name);
        o->setProperty ("vendor", e.vendor);
        o->setProperty ("format", e.format);
        o->setProperty ("sub", e.subCategories);
        (e.instrument ? instruments : effects).add (juce::var (o));
    }
    for (const auto& s : caches.sources)
        sources.add (s);
    auto* r = new juce::DynamicObject();
    r->setProperty ("ok", ! caches.sources.isEmpty());
    r->setProperty ("sources", sources);
    r->setProperty ("instruments", instruments);
    r->setProperty ("effects", effects);
    return juce::var (r);
}
}
