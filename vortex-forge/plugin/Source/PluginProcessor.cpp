#include "PluginProcessor.h"
#include "PluginEditor.h"

VortexForgeProcessor::VortexForgeProcessor()
    : AudioProcessor (BusesProperties()
                          .withInput ("Input", juce::AudioChannelSet::stereo(), true)
                          .withOutput ("Output", juce::AudioChannelSet::stereo(), true))
{
}

bool VortexForgeProcessor::isBusesLayoutSupported (const BusesLayout& layouts) const
{
    const auto& out = layouts.getMainOutputChannelSet();
    if (out != juce::AudioChannelSet::mono() && out != juce::AudioChannelSet::stereo())
        return false;
    return layouts.getMainInputChannelSet() == out;
}

void VortexForgeProcessor::prepareToPlay (double sampleRate, int)
{
    currentSampleRate = sampleRate;
    // Allocate once here, never on the audio thread.
    recordBuffer.setSize (1, (int) (maxRecordSeconds * sampleRate), false, true, false);
    recordPos = 0;
}

void VortexForgeProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer&)
{
    juce::ScopedNoDenormals noDenormals;

    double beat = -1.0;
    if (auto* head = getPlayHead())
        if (auto pos = head->getPosition())
        {
            if (auto hostTempo = pos->getBpm())
                bpm.store (*hostTempo);
            if (auto ppq = pos->getPpqPosition(); ppq && pos->getIsPlaying())
                beat = *ppq;
        }

    const int numSamples = buffer.getNumSamples();
    const int numCh = juce::jmin (buffer.getNumChannels(), getTotalNumInputChannels());

    float peak = 0.0f;
    for (int ch = 0; ch < numCh; ++ch)
        peak = juce::jmax (peak, buffer.getMagnitude (ch, 0, numSamples));
    level.store (juce::jmax (peak, level.load() * 0.9f));

    if (recording.load() && numCh > 0)
    {
        const int start = recordPos.load();
        if (start == 0)
            recordBeat.store (beat);
        const int n = juce::jmin (numSamples, recordBuffer.getNumSamples() - start);
        if (n > 0)
        {
            auto* dst = recordBuffer.getWritePointer (0, start);
            juce::FloatVectorOperations::copy (dst, buffer.getReadPointer (0), n);
            for (int ch = 1; ch < numCh; ++ch)
                juce::FloatVectorOperations::add (dst, buffer.getReadPointer (ch), n);
            if (numCh > 1)
                juce::FloatVectorOperations::multiply (dst, 1.0f / (float) numCh, n);
            recordPos.store (start + n);
        }
        else
        {
            recording.store (false);   // buffer full: stop, the UI picks it up
        }
    }
    // Audio passes through unchanged.
}

void VortexForgeProcessor::startRecording()
{
    recordPos = 0;
    recording = true;
}

double VortexForgeProcessor::recordedSeconds() const noexcept
{
    return recordPos.load() / currentSampleRate;
}

juce::File VortexForgeProcessor::stopRecording()
{
    recording = false;
    const int numSamples = recordPos.load();
    if (numSamples < (int) (0.3 * currentSampleRate))
        return {};

    auto dir = juce::File::getSpecialLocation (juce::File::userDocumentsDirectory)
                   .getChildFile ("VortexForge").getChildFile ("recordings");
    dir.createDirectory();
    auto file = dir.getNonexistentChildFile ("hum-" + juce::Time::getCurrentTime().formatted ("%Y%m%d-%H%M%S"), ".wav");

    juce::WavAudioFormat wav;
    std::unique_ptr<juce::OutputStream> stream (file.createOutputStream());
    if (stream == nullptr)
        return {};
    std::unique_ptr<juce::AudioFormatWriter> writer (
        wav.createWriterFor (stream.get(), currentSampleRate, 1, 24, {}, 0));
    if (writer == nullptr)
        return {};
    stream.release();   // the writer owns it now
    writer->writeFromAudioSampleBuffer (recordBuffer, 0, numSamples);
    return file;
}

void VortexForgeProcessor::getStateInformation (juce::MemoryBlock& dest)
{
    if (auto xml = state.createXml())
        copyXmlToBinary (*xml, dest);
}

void VortexForgeProcessor::setStateInformation (const void* data, int size)
{
    if (auto xml = getXmlFromBinary (data, size))
        state = juce::ValueTree::fromXml (*xml);
}

juce::AudioProcessorEditor* VortexForgeProcessor::createEditor()
{
    return new VortexForgeEditor (*this);
}

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()
{
    return new VortexForgeProcessor();
}
