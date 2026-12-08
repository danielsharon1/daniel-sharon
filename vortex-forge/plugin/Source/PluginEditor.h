#pragma once

#include <JuceHeader.h>
#include "PluginProcessor.h"

/** One produced file (or a job still running) in the results list. */
struct ForgeResultItem
{
    juce::String jobId;
    juce::String title;
    juce::String status;     // "running 40%", "ready", "error: ..."
    juce::File file;         // empty while running
};

/** The results list: rows can be dragged straight onto the Cubase timeline. */
class ResultsList : public juce::Component, private juce::ListBoxModel
{
public:
    ResultsList();
    int addPending (const juce::String& jobId, const juce::String& title);
    void updateJob (const juce::String& jobId, const juce::String& status);
    void completeJob (const juce::String& jobId, const juce::Array<juce::File>& files, const juce::StringArray& labels);
    void resized() override { list.setBounds (getLocalBounds()); }

private:
    int getNumRows() override { return items.size(); }
    void paintListBoxItem (int, juce::Graphics&, int, int, bool) override {}
    juce::Component* refreshComponentForRow (int row, bool selected, juce::Component* existing) override;
    void listBoxItemDoubleClicked (int row, const juce::MouseEvent&) override;

    class Row;
    juce::ListBox list { "results", this };
    juce::Array<ForgeResultItem> items;
};

/** A tab page that lays out its children through a callback. */
struct Panel : public juce::Component
{
    std::function<void()> onResize;
    void resized() override { if (onResize) onResize(); }
};

/** Input level bar for the recorder. */
struct LevelMeter : public juce::Component
{
    float level = 0.0f;
    bool hot = false;
    void paint (juce::Graphics& g) override
    {
        auto r = getLocalBounds().toFloat();
        g.setColour (juce::Colour (0xff1c1c28));
        g.fillRoundedRectangle (r, 3.0f);
        g.setColour (hot ? juce::Colour (0xffff6b6b) : juce::Colour (0xff8a5cff));
        g.fillRoundedRectangle (r.withWidth (r.getWidth() * juce::jlimit (0.0f, 1.0f, level)), 3.0f);
    }
};

class VortexForgeEditor : public juce::AudioProcessorEditor,
                          public juce::FileDragAndDropTarget,
                          private juce::Timer
{
public:
    explicit VortexForgeEditor (VortexForgeProcessor&);
    ~VortexForgeEditor() override;

    void paint (juce::Graphics&) override;
    void resized() override;

    bool isInterestedInFileDrag (const juce::StringArray& files) override;
    void filesDropped (const juce::StringArray& files, int, int) override;

private:
    void timerCallback() override;
    void checkEngine();
    void updateModeVisibility();

    void onGenerate();
    void onRemix();
    void onRecordToggle();
    void onConvertHum (const juce::File& wav);
    void startJob (const juce::String& endpoint, const juce::var& body, const juce::String& title);
    double effectiveBpm() const;
    void setStatus (const juce::String& text, bool isError = false);

    VortexForgeProcessor& processor;
    ForgeClient& client;

    juce::TabbedComponent tabs { juce::TabbedButtonBar::TabsAtTop };
    Panel createTab, remixTab, humTab;

    // --- Create
    juce::ToggleButton simpleMode { "Simple" }, advancedMode { "Advanced" };
    juce::Label descLabel { {}, "Describe the track" }, styleLabel { {}, "Style / genre" }, lyricsLabel { {}, "Lyrics & structure" };
    juce::TextEditor description, style, lyrics;
    juce::TextButton templateButton { "Insert template" };
    juce::ComboBox genrePreset;
    juce::Label durationLabel { {}, "Length" };
    juce::Slider duration { juce::Slider::LinearHorizontal, juce::Slider::TextBoxRight };
    juce::ToggleButton useProjectTempo { "Project tempo" }, instrumental { "Instrumental" };
    juce::Slider bpm { juce::Slider::IncDecButtons, juce::Slider::TextBoxLeft };
    juce::ComboBox variations;
    juce::TextButton generateButton { "Generate" };

    // --- Remix
    juce::Label remixSourceLabel { {}, "Drop an audio file here, or browse" };
    juce::TextButton browseSource { "Browse..." };
    juce::File remixSource;
    juce::Label remixStyleLabel { {}, "New style" };
    juce::TextEditor remixStyle;
    juce::Label strengthLabel { {}, "Keep original" };
    juce::Slider strength { juce::Slider::LinearHorizontal, juce::Slider::TextBoxRight };
    juce::TextButton remixButton { "Remix" };

    // --- Hum
    juce::TextButton recordButton { "Record" };
    juce::TextButton loadHum { "Load WAV..." };
    juce::Label recordInfo { {}, "Put Vortex Forge on an audio track with your mic as input, enable monitoring, then Record." };
    juce::Label instrumentLabel { {}, "Instrument" };
    juce::ComboBox instrument;
    juce::ToggleButton quantize { "Quantise to 1/16" }, renderAudio { "Also render audio with AI" };
    LevelMeter meter;

    // --- shared
    ResultsList results;
    juce::Label status;
    std::unique_ptr<juce::FileChooser> chooser;
    int healthCountdown = 0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (VortexForgeEditor)
};
