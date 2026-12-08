#pragma once

#include <JuceHeader.h>
#include "ForgeClient.h"

/**
    Vortex Forge runs as an insert effect on an audio track in Cubase.

    - Audio passes through untouched.
    - "Record" captures the track's input (your mic) into memory; on stop it is
      written to a WAV and sent to the engine for hum -> MIDI.
    - The host tempo is read from the play head so generated tracks and MIDI
      land on the project's grid.
*/
class VortexForgeProcessor : public juce::AudioProcessor
{
public:
    VortexForgeProcessor();
    ~VortexForgeProcessor() override = default;

    void prepareToPlay (double sampleRate, int samplesPerBlock) override;
    void releaseResources() override {}
    bool isBusesLayoutSupported (const BusesLayout&) const override;
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;
    using AudioProcessor::processBlock;   // keep the double-precision overload visible

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }

    const juce::String getName() const override { return "Vortex Forge"; }
    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 0.0; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram (int) override {}
    const juce::String getProgramName (int) override { return {}; }
    void changeProgramName (int, const juce::String&) override {}

    void getStateInformation (juce::MemoryBlock&) override;
    void setStateInformation (const void*, int) override;

    // ---- recorder (UI thread) ----
    void startRecording();
    /** Stops and writes the take to a WAV file. Returns the file, or {} if nothing was recorded. */
    juce::File stopRecording();
    bool isRecording() const noexcept { return recording.load(); }
    double recordedSeconds() const noexcept;
    /** The song position, in beats, where the take began; negative if the project wasn't playing. */
    double recordedFromBeat() const noexcept { return recordBeat.load(); }
    float inputLevel() const noexcept { return level.load(); }

    double hostBpm() const noexcept { return bpm.load(); }

    ForgeClient& client() noexcept { return forge; }
    juce::ValueTree& uiState() noexcept { return state; }

    static constexpr double maxRecordSeconds = 120.0;

private:
    ForgeClient forge;
    juce::ValueTree state { "VortexForgeState" };

    juce::AudioBuffer<float> recordBuffer;     // mono, preallocated in prepareToPlay
    std::atomic<int> recordPos { 0 };
    std::atomic<double> recordBeat { -1.0 };
    std::atomic<bool> recording { false };
    std::atomic<float> level { 0.0f };
    std::atomic<double> bpm { 120.0 };
    double currentSampleRate = 44100.0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (VortexForgeProcessor)
};
