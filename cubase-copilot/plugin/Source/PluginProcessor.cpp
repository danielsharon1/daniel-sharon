#include "PluginProcessor.h"
#include "PluginEditor.h"
#include <juce_audio_formats/juce_audio_formats.h>

CopilotProcessor::CopilotProcessor()
    : AudioProcessor (BusesProperties()
                          .withInput  ("Input",  juce::AudioChannelSet::stereo(), true)
                          .withOutput ("Output", juce::AudioChannelSet::stereo(), true))
{
}

bool CopilotProcessor::isBusesLayoutSupported (const BusesLayout& layouts) const
{
    const auto out = layouts.getMainOutputChannelSet();
    if (out != juce::AudioChannelSet::mono() && out != juce::AudioChannelSet::stereo())
        return false;
    return out == layouts.getMainInputChannelSet();
}

void CopilotProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer&)
{
    // In-place processing: input channels already hold the audio, so leaving them alone is a
    // pass-through. Only clear outputs that have no matching input.
    for (auto ch = getTotalNumInputChannels(); ch < getTotalNumOutputChannels(); ++ch)
        buffer.clear (ch, 0, buffer.getNumSamples());

    if (! previewOn.load())
        return;
    const juce::SpinLock::ScopedTryLockType lock (previewLock);
    if (! lock.isLocked() || previewBuf.getNumSamples() == 0)
        return;
    // linear interpolation from the file's rate to the host's
    const double step = previewRate / hostRate.load();
    const int len = previewBuf.getNumSamples(), srcCh = previewBuf.getNumChannels(), outCh = buffer.getNumChannels();
    for (int i = 0; i < buffer.getNumSamples(); ++i)
    {
        const int i0 = (int) previewPos;
        if (i0 + 1 >= len) { previewOn = false; break; }
        const float frac = (float) (previewPos - i0);
        for (int ch = 0; ch < outCh; ++ch)
        {
            const auto* src = previewBuf.getReadPointer (juce::jmin (ch, srcCh - 1));
            buffer.addSample (ch, i, 0.5f * (src[i0] + frac * (src[i0 + 1] - src[i0])));
        }
        previewPos += step;
    }
}

bool CopilotProcessor::startPreview (const juce::File& file)
{
    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> reader (formats.createReaderFor (file));
    if (reader == nullptr || reader->sampleRate <= 0)
        return false;
    const auto frames = (int) juce::jmin<juce::int64> (reader->lengthInSamples, (juce::int64) (reader->sampleRate * 30));
    juce::AudioBuffer<float> buf ((int) juce::jlimit (1u, 2u, reader->numChannels), frames);
    if (frames <= 1 || ! reader->read (&buf, 0, frames, 0, true, buf.getNumChannels() > 1))
        return false;
    const juce::SpinLock::ScopedLockType lock (previewLock);
    previewBuf = std::move (buf);
    previewRate = reader->sampleRate;
    previewPos = 0.0;
    previewOn = true;
    return true;
}

void CopilotProcessor::stopPreview()
{
    previewOn = false;
}

juce::AudioProcessorEditor* CopilotProcessor::createEditor()
{
    return new CopilotEditor (*this);
}

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()
{
    return new CopilotProcessor();
}
