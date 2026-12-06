// Tests readCubaseDeviceSettings / scanHardware on a fake Cubase settings folder (juce_core only, no devices).
#include "../Source/HardwareInfo.h"
#include <cstdio>

static int failures = 0;
static void expect (bool ok, const char* what) { std::printf ("%s  %s\n", ok ? "PASS" : "FAIL", what); if (! ok) ++failures; }

int main()
{
    const auto dir = juce::File::getSpecialLocation (juce::File::tempDirectory).getChildFile ("copilot_hw_test");
    dir.deleteRecursively(); dir.createDirectory();
    // Cubase 11's formats as found on Daniel's PC (2026-12-06), names only
    dir.getChildFile ("Defaults.xml").replaceWithText (R"X(<?xml version="1.0" encoding="utf-8"?>
<Preferences><list name="Root" type="list">
<item><string name="Group" value="BAIOS"/><member name="Values"><string name="DeviceName" value="Focusrite USB ASIO"/>
 <obj class="CmLinkedList" name="KnownDevices"><list name="obj" type="obj"><obj class="CmString"><string name="s" value="Focusrite USB ASIO"/></obj><obj class="CmString"><string name="s" value="Generic Low Latency ASIO Driver"/></obj></list></obj>
 <int name="ProcessLevel" value="0"/></member></item>
<item><string name="Group" value="All MIDI Inputs"/><member name="Values"><member name="Excluded"><list name="PortIDs" type="string">
 <item value="I|Windows MIDI|Copilot MCU From Cubase"/><item value="I|Windows MIDI|Copilot MCU To Cubase"/></list></member></member></item>
<item><string name="Group" value="Studio"/><member name="Values"><obj class="PStudioSetup" name="DeviceList"><list name="Devices" type="list">
 <item><string name="Category" value="Remote Devices"/><string name="Name" value="Mackie Control"/></item></list></obj></member></item>
<item><string name="Group" value="Mackie Control"/><member name="Values">
 <obj class="CmString" name="InputDevice"><string name="s" value="Windows MIDI"/></obj><obj class="CmString" name="InputPort"><string name="s" value="Copilot MCU To Cubase"/></obj>
 <obj class="CmString" name="OutputPort"><string name="s" value="Copilot MCU From Cubase"/></obj></member></item>
<item><string name="Group" value="Generic Remote"/><member name="Values"><obj class="FNPath" name="RemoteScript"><int name="Type" value="1"/></obj></member></item>
</list></Preferences>)X");
    dir.getChildFile ("Port Setup.xml").replaceWithText (R"X(<PortSetup><list name="Settings" type="list">
<item><string name="ID" value="I|Windows MIDI|V49"/></item><item><string name="ID" value="I|Windows MIDI|MIDIIN2 (V49)"/></item>
<item><string name="ID" value="O|Windows MIDI|V49"/></item><item><string name="ID" value="I|Focusrite USB ASIO|Input 1"/><string name="Role" value="left"/></item>
</list></PortSetup>)X");

    const auto r = copilot::readCubaseDeviceSettings (dir);
    expect ((bool) r["ok"], "Defaults.xml is read");
    expect (r["driver"].toString() == "Focusrite USB ASIO", "the ASIO driver Cubase uses (BAIOS DeviceName)");
    expect (r["knownDrivers"].size() == 2, "the drivers Cubase knows");
    expect (r["notInAllMidi"].size() == 2 && r["notInAllMidi"][0].toString() == "Copilot MCU From Cubase", "ports left out of All MIDI Inputs");
    expect (r["remotes"].size() == 1 && r["remotes"][0]["name"].toString() == "Mackie Control" && r["remotes"][0]["in"].toString() == "Copilot MCU To Cubase"
            && r["remotes"][0]["out"].toString() == "Copilot MCU From Cubase", "Mackie Control with its ports; Generic Remote isn't a device");
    expect (r["seenMidiIn"].size() == 2 && r["seenMidiIn"][0].toString() == "V49", "MIDI inputs Cubase has seen (Port Setup.xml)");
    const auto none2 = copilot::readCubaseDeviceSettings (dir.getChildFile ("missing"));
    expect (! (bool) none2["ok"], "a missing folder is not ok");
    const auto hw = copilot::scanHardware (dir, true);
    expect ((bool) hw["ok"] && hw["midiIn"].isArray() && hw["cubase"]["driver"].toString() == "Focusrite USB ASIO", "scanHardware lists (no devices here) and adds Cubase's settings");
    expect (copilot::scanHardware (dir, false)["cubase"].isVoid(), "a light scan skips Cubase's settings");
    dir.deleteRecursively();
    std::printf ("%d failure(s)\n", failures);
    return failures ? 1 : 0;
}
