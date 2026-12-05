#pragma once

#include <juce_audio_processors/juce_audio_processors.h>
#include <atomic>
#include "MidiBridge.h"

// Audio passes through untouched; the plugin exists to host the Copilot chat inside Cubase.
class CopilotProcessor final : public juce::AudioProcessor
{
public:
    CopilotProcessor();
    ~CopilotProcessor() override = default;

    void prepareToPlay (double sampleRate, int) override { hostRate = sampleRate > 0 ? sampleRate : 44100.0; }
    void releaseResources() override {}
    bool isBusesLayoutSupported (const BusesLayout& layouts) const override;
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;
    using AudioProcessor::processBlock;

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }

    const juce::String getName() const override { return "Copilot"; }
    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 0.0; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram (int) override {}
    const juce::String getProgramName (int) override { return {}; }
    void changeProgramName (int, const juce::String&) override {}

    void getStateInformation (juce::MemoryBlock&) override {}
    void setStateInformation (const void*, int) override {}

    // The sample browser's preview: a sound file (at most 30 s) decoded on the message thread and mixed into this
    // insert's output (Stereo Out) at -6 dB, so the user hears it through Cubase. Returns false if it can't be read.
    bool startPreview (const juce::File& file);
    void stopPreview();
    bool isPreviewing() const { return previewOn.load(); }

    MidiBridge bridge;   // lives as long as the plugin, so ports stay open while the window is closed

private:
    juce::SpinLock previewLock;
    juce::AudioBuffer<float> previewBuf;
    double previewRate = 44100.0, previewPos = 0.0;
    std::atomic<double> hostRate { 44100.0 };
    std::atomic<bool> previewOn { false };

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (CopilotProcessor)
};
