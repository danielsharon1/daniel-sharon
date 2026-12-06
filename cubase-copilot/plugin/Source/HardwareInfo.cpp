#include "HardwareInfo.h"

#include <functional>
#include <map>

#if JUCE_MODULE_AVAILABLE_juce_audio_devices
 #include <juce_audio_devices/juce_audio_devices.h>
#endif

#if defined (_WIN32)
 #ifndef NOMINMAX
  #define NOMINMAX
 #endif
 #ifndef WIN32_LEAN_AND_MEAN
  #define WIN32_LEAN_AND_MEAN
 #endif
 #include <windows.h>
#endif

namespace copilot
{
namespace
{
    juce::Array<juce::var> toVar (const juce::StringArray& a)
    {
        juce::Array<juce::var> out;
        for (const auto& s : a)
            out.add (s);
        return out;
    }

   #if defined (_WIN32)
    // HKLM\SOFTWARE\ASIO\<driver name>: every ASIO driver installed (also the 32-bit view, for old drivers).
    juce::StringArray asioDrivers()
    {
        juce::StringArray out;
        for (const auto view : { KEY_WOW64_64KEY, KEY_WOW64_32KEY })
        {
            HKEY key = nullptr;
            if (RegOpenKeyExW (HKEY_LOCAL_MACHINE, L"SOFTWARE\\ASIO", 0, KEY_READ | view, &key) != ERROR_SUCCESS)
                continue;
            wchar_t name[256];
            for (DWORD i = 0;; ++i)
            {
                DWORD len = 256;
                if (RegEnumKeyExW (key, i, name, &len, nullptr, nullptr, nullptr, nullptr) != ERROR_SUCCESS)
                    break;
                out.addIfNotAlreadyThere (juce::String (name));
            }
            RegCloseKey (key);
        }
        return out;
    }
   #else
    juce::StringArray asioDrivers() { return {}; }
   #endif
}

// Cubase 11's own formats (Cubase 11_64, live run 60 prep):
//   Defaults.xml  <item><string name="Group" value="G"/><member name="Values">…</member></item> per group:
//     BAIOS: <string name="DeviceName" value="<ASIO driver in use>"/>, KnownDevices: <obj class="CmString"><string name="s" value=…/>
//     All MIDI Inputs: <member name="Excluded"><list name="PortIDs"><item value="I|Windows MIDI|<port>"/> (not in All MIDI Inputs)
//     Studio: DeviceList > Devices > <item><string name="Category" value="Remote Devices"/><string name="Name" value=…/>
//     <remote device name>: <obj class="CmString" name="InputPort"><string name="s" value=…/>, OutputPort likewise
//   Port Setup.xml  <item><string name="ID" value="I|Windows MIDI|V49"/>: every port Cubase has seen ("I|<driver>|<port>")
juce::var readCubaseDeviceSettings (const juce::File& folder)
{
    auto* result = new juce::DynamicObject();
    juce::String driver;
    juce::Array<juce::var> known, excluded, remotes, seenIn;
    std::map<juce::String, const juce::XmlElement*> groups;
    std::unique_ptr<juce::XmlElement> defaults, ports;
    const auto defaultsFile = folder.getChildFile ("Defaults.xml"), portsFile = folder.getChildFile ("Port Setup.xml");
    if (defaultsFile.existsAsFile() && defaultsFile.getSize() < 16 * 1024 * 1024)
        defaults = juce::XmlDocument::parse (defaultsFile);
    if (portsFile.existsAsFile() && portsFile.getSize() < 4 * 1024 * 1024)
        ports = juce::XmlDocument::parse (portsFile);

    // every <item> with a Group, wherever it is
    std::function<void (const juce::XmlElement&)> scan = [&] (const juce::XmlElement& e)
    {
        for (auto* c : e.getChildIterator())
        {
            if (c->hasTagName ("item"))
                for (auto* g : c->getChildIterator())
                    if (g->hasTagName ("string") && g->getStringAttribute ("name") == "Group")
                    {
                        groups[g->getStringAttribute ("value")] = c;
                        break;
                    }
            scan (*c);
        }
    };
    if (defaults != nullptr)
        scan (*defaults);

    // <tag name="n" …> anywhere below e
    std::function<const juce::XmlElement* (const juce::XmlElement*, const juce::String&)> named = [&] (const juce::XmlElement* e, const juce::String& n) -> const juce::XmlElement*
    {
        if (e == nullptr) return nullptr;
        for (auto* c : e->getChildIterator())
        {
            if (c->getStringAttribute ("name") == n) return c;
            if (auto* d = named (c, n)) return d;
        }
        return nullptr;
    };
    // the CmString values ("s") below e
    std::function<void (const juce::XmlElement*, juce::Array<juce::var>&)> strings = [&] (const juce::XmlElement* e, juce::Array<juce::var>& out)
    {
        if (e == nullptr) return;
        for (auto* c : e->getChildIterator())
        {
            if (c->hasTagName ("string") && c->getStringAttribute ("name") == "s") out.addIfNotAlreadyThere (c->getStringAttribute ("value"));
            strings (c, out);
        }
    };
    auto group = [&] (const juce::String& g) -> const juce::XmlElement* { auto it = groups.find (g); return it == groups.end() ? nullptr : it->second; };

    if (auto* baios = group ("BAIOS"))
    {
        if (auto* d = named (baios, "DeviceName")) driver = d->getStringAttribute ("value");
        strings (named (baios, "KnownDevices"), known);
    }
    if (auto* all = named (group ("All MIDI Inputs"), "Excluded"))
        for (auto* l : all->getChildIterator())
            for (auto* it : l->getChildIterator())
                if (it->hasAttribute ("value")) excluded.add (it->getStringAttribute ("value").fromLastOccurrenceOf ("|", false, false));
    if (auto* devices = named (group ("Studio"), "Devices"))
        for (auto* it : devices->getChildIterator())
        {
            juce::String cat, name;
            for (auto* f : it->getChildIterator())
            {
                if (f->getStringAttribute ("name") == "Category") cat = f->getStringAttribute ("value");
                if (f->getStringAttribute ("name") == "Name") name = f->getStringAttribute ("value");
            }
            if (cat != "Remote Devices" || name.isEmpty()) continue;
            auto* o = new juce::DynamicObject();
            o->setProperty ("name", name);
            juce::Array<juce::var> in, out;
            strings (named (group (name), "InputPort"), in);
            strings (named (group (name), "OutputPort"), out);
            o->setProperty ("in", in.isEmpty() ? juce::var() : in[0]);
            o->setProperty ("out", out.isEmpty() ? juce::var() : out[0]);
            remotes.add (juce::var (o));
        }
    if (ports != nullptr)
    {
        std::function<void (const juce::XmlElement&)> ids = [&] (const juce::XmlElement& e)
        {
            for (auto* c : e.getChildIterator())
            {
                if (c->hasTagName ("string") && c->getStringAttribute ("name") == "ID")
                {
                    const auto parts = juce::StringArray::fromTokens (c->getStringAttribute ("value"), "|", {});
                    if (parts.size() == 3 && parts[0] == "I" && parts[1] == "Windows MIDI") seenIn.addIfNotAlreadyThere (parts[2]);
                }
                ids (*c);
            }
        };
        ids (*ports);
    }
    result->setProperty ("ok", defaults != nullptr);
    result->setProperty ("driver", driver);
    result->setProperty ("knownDrivers", known);
    result->setProperty ("notInAllMidi", excluded);
    result->setProperty ("remotes", remotes);
    result->setProperty ("seenMidiIn", seenIn);
    return juce::var (result);
}

juce::var scanHardware (const juce::File& cubaseSettingsFolder, bool full)
{
    auto* result = new juce::DynamicObject();
    juce::StringArray midiIn, midiOut, audioOut, audioIn;
   #if JUCE_MODULE_AVAILABLE_juce_audio_devices
    for (const auto& d : juce::MidiInput::getAvailableDevices())
        midiIn.add (d.name);
    for (const auto& d : juce::MidiOutput::getAvailableDevices())
        midiOut.add (d.name);
   #if JUCE_WINDOWS && JUCE_WASAPI
    // Windows' own names for the sound devices ("Speakers (Focusrite USB Audio)"): listed, never opened
    if (std::unique_ptr<juce::AudioIODeviceType> wasapi { juce::AudioIODeviceType::createAudioIODeviceType_WASAPI (juce::WASAPIDeviceMode::shared) })
    {
        wasapi->scanForDevices();
        audioOut = wasapi->getDeviceNames (false);
        audioIn = wasapi->getDeviceNames (true);
    }
   #endif
   #endif
    result->setProperty ("ok", true);
    result->setProperty ("midiIn", toVar (midiIn));
    result->setProperty ("midiOut", toVar (midiOut));
    result->setProperty ("audioOut", toVar (audioOut));
    result->setProperty ("audioIn", toVar (audioIn));
    if (full)
    {
        result->setProperty ("asio", toVar (asioDrivers()));
        result->setProperty ("cubase", readCubaseDeviceSettings (cubaseSettingsFolder));
    }
    return juce::var (result);
}
}
