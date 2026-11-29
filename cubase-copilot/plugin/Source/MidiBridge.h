#pragma once

#include <juce_audio_devices/juce_audio_devices.h>
#include <juce_events/juce_events.h>

#include <deque>
#include <map>
#include <memory>

// Opens system MIDI ports (e.g. the loopMIDI "Copilot MCU" pair) from inside the plugin and
// relays messages to and from the chat page. Everything except the MIDI callback runs on the
// message thread; incoming messages are queued and delivered from there.
class MidiBridge final : private juce::MidiInputCallback,
                         private juce::AsyncUpdater
{
public:
    MidiBridge() = default;
    ~MidiBridge() override;

    // Set by the editor while it is open. Receives {type:"in", port, bytes:[...]}.
    std::function<void (const juce::var&)> onIncoming;

    juce::var listPorts() const;              // {type:"ports", inputs:[names], outputs:[names]}
    bool openInput (const juce::String& name);
    bool send (const juce::String& portName, const juce::var& bytes);
    void closeAll();

private:
    void handleIncomingMidiMessage (juce::MidiInput* source, const juce::MidiMessage& message) override;
    void handleAsyncUpdate() override;

    std::map<juce::String, std::unique_ptr<juce::MidiInput>> inputs;
    std::map<juce::String, std::unique_ptr<juce::MidiOutput>> outputs;

    struct Pending { juce::String port; std::vector<juce::uint8> bytes; };
    juce::CriticalSection queueLock;
    std::deque<Pending> queue;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (MidiBridge)
};
