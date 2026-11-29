#include "MidiBridge.h"

MidiBridge::~MidiBridge()
{
    cancelPendingUpdate();
    closeAll();
}

juce::var MidiBridge::listPorts() const
{
    juce::Array<juce::var> ins, outs;
    for (const auto& d : juce::MidiInput::getAvailableDevices())  ins.add (d.name);
    for (const auto& d : juce::MidiOutput::getAvailableDevices()) outs.add (d.name);

    auto* obj = new juce::DynamicObject();
    obj->setProperty ("type", "ports");
    obj->setProperty ("inputs", ins);
    obj->setProperty ("outputs", outs);
    return juce::var (obj);
}

bool MidiBridge::openInput (const juce::String& name)
{
    if (inputs.count (name) > 0)
        return true;

    for (const auto& d : juce::MidiInput::getAvailableDevices())
    {
        if (d.name != name)
            continue;

        if (auto in = juce::MidiInput::openDevice (d.identifier, this))
        {
            in->start();
            inputs[name] = std::move (in);
            return true;
        }
    }
    return false;
}

bool MidiBridge::send (const juce::String& portName, const juce::var& bytes)
{
    auto* arr = bytes.getArray();
    if (arr == nullptr || arr->isEmpty())
        return false;

    auto it = outputs.find (portName);
    if (it == outputs.end())
    {
        for (const auto& d : juce::MidiOutput::getAvailableDevices())
            if (d.name == portName)
                if (auto out = juce::MidiOutput::openDevice (d.identifier))
                    it = outputs.emplace (portName, std::move (out)).first;

        if (it == outputs.end())
            return false;
    }

    std::vector<juce::uint8> data;
    data.reserve ((size_t) arr->size());
    for (const auto& b : *arr)
        data.push_back ((juce::uint8) ((int) b & 0xff));

    it->second->sendMessageNow (juce::MidiMessage (data.data(), (int) data.size()));
    return true;
}

void MidiBridge::closeAll()
{
    for (auto& [name, in] : inputs)
        in->stop();
    inputs.clear();
    outputs.clear();
}

void MidiBridge::handleIncomingMidiMessage (juce::MidiInput* source, const juce::MidiMessage& message)
{
    if (message.isActiveSense() || message.isMidiClock())
        return;

    Pending p;
    p.port = source != nullptr ? source->getName() : juce::String();
    p.bytes.assign (message.getRawData(), message.getRawData() + message.getRawDataSize());

    {
        const juce::ScopedLock sl (queueLock);
        if (queue.size() > 4096)
            queue.pop_front();
        queue.push_back (std::move (p));
    }
    triggerAsyncUpdate();
}

void MidiBridge::handleAsyncUpdate()
{
    std::deque<Pending> batch;
    {
        const juce::ScopedLock sl (queueLock);
        batch.swap (queue);
    }

    if (! onIncoming)
        return;

    for (auto& p : batch)
    {
        juce::Array<juce::var> bytes;
        for (auto b : p.bytes)
            bytes.add ((int) b);

        auto* obj = new juce::DynamicObject();
        obj->setProperty ("type", "in");
        obj->setProperty ("port", p.port);
        obj->setProperty ("bytes", bytes);
        onIncoming (juce::var (obj));
    }
}
