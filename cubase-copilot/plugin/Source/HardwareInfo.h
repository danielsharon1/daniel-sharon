#pragma once

#include <juce_core/juce_core.h>

// The audio and MIDI hardware on this computer, as Windows and Cubase see it (read only):
//   midiIn / midiOut   the MIDI ports Windows offers (a keyboard, a controller, loopMIDI's virtual ports)
//   audioOut / audioIn  Windows audio endpoints by name ("Speakers (Focusrite USB Audio)")
//   asio               installed ASIO drivers (HKLM\SOFTWARE\ASIO), the ones Cubase can use
//   cubase             what Cubase's own settings files say about its audio driver and remote devices
// Copilot (the page) decides what each device is and what to suggest; this only lists.
namespace copilot
{
    // { ok, midiIn: [..], midiOut: [..], audioOut: [..], audioIn: [..], asio: [..], cubase: readCubaseDeviceSettings() }
    juce::var scanHardware (const juce::File& cubaseSettingsFolder, bool full);   // full: Cubase's settings and the ASIO list too

    // Cubase's own device settings (Defaults.xml, Port Setup.xml): { ok, driver (the ASIO driver in use), knownDrivers,
    // notInAllMidi (ports left out of All MIDI Inputs), remotes: [{ name, in, out }], seenMidiIn }. Pure juce_core.
    juce::var readCubaseDeviceSettings (const juce::File& cubaseSettingsFolder);
}
