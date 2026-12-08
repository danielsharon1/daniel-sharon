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
    juce::String style, lyrics;   // what it was made from: where a remix of it starts
    double bpm = 0.0;

    bool isPending() const { return file == juce::File() && ! status.startsWith ("error"); }
    bool isAudio() const   { return file.existsAsFile() && ! file.hasFileExtension ("mid"); }
};

/** The results list: rows can be dragged straight onto the Cubase timeline. */
class ResultsList : public juce::Component, private juce::ListBoxModel
{
public:
    ResultsList();
    struct Produced { juce::File file; juce::String label; double bpm = 0.0; };

    void addPending (const ForgeResultItem&);
    void updateJob (const juce::String& jobId, const juce::String& status);
    void completeJob (const juce::String& jobId, const juce::Array<Produced>&);
    void resized() override { list.setBounds (getLocalBounds()); }

    const juce::Array<ForgeResultItem>& getItems() const noexcept { return items; }
    juce::String toJson() const;
    void fromJson (const juce::String&);

    std::function<void (const ForgeResultItem&)> onRemix;   // a track's remix button was pressed
    std::function<void()> onChange;                         // a row was added, or finished

private:
    void refresh();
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
    void openRemix (const ForgeResultItem&);
    void closeRemix();
    void onRemix();
    void loadGenres();
    void addGenreTo (juce::ComboBox&, juce::TextEditor&);
    void showGenreOf (const juce::String& text);
    void onRecordToggle();
    void onConvertHum (const juce::File& wav, double fromBeat = -1.0);
    void startJob (const juce::String& endpoint, const juce::var& body, const juce::String& title);
    void watchJob (const juce::String& jobId);
    void finishJob (const juce::String& jobId, const ForgeClient::Response&);
    double effectiveBpm() const;
    void setStatus (const juce::String& text, bool isError = false);

    VortexForgeProcessor& processor;
    ForgeClient& client;

    juce::TabbedComponent tabs { juce::TabbedButtonBar::TabsAtTop };
    Panel createTab, humTab;

    // --- Create
    juce::ToggleButton simpleMode { "Simple" }, advancedMode { "Advanced" };
    juce::Label descLabel { {}, "Describe the track" }, styleLabel { {}, "Style / genre" }, lyricsLabel { {}, "Lyrics & structure" };
    juce::TextEditor description, style, lyrics;
    juce::TextButton templateButton { "Insert template" };
    juce::ComboBox genrePreset;
    juce::Label genreHint;          // the genre the description was recognised as
    int genreHintCountdown = 0;
    juce::Label durationLabel { {}, "Length" };
    juce::Slider duration { juce::Slider::LinearHorizontal, juce::Slider::TextBoxRight };
    juce::ToggleButton useProjectTempo { "Project tempo" }, instrumental { "Instrumental" };
    juce::Slider bpm { juce::Slider::IncDecButtons, juce::Slider::TextBoxLeft };
    juce::ComboBox variations;
    juce::TextButton generateButton { "Generate" };

    // --- Remix: a page over the tabs, opened from a track in the results list
    Panel remixPage;
    ForgeResultItem remixSource;
    juce::TextButton remixBack { "< Back" };
    juce::Label remixTitle, remixStyleLabel { {}, "New style" }, remixLyricsLabel { {}, "Lyrics" };
    juce::TextEditor remixStyle, remixLyrics;
    juce::ComboBox remixGenre;
    juce::Label closeLabel { {}, "Close to the original" }, differentLabel { {}, "Very different" };
    juce::Slider remixChange { juce::Slider::LinearHorizontal, juce::Slider::NoTextBox };
    juce::ComboBox remixVariations;
    juce::ToggleButton remixKeepTempo { "Keep the original's tempo" };
    juce::TextButton remixButton { "Remix" };

    // --- Hum
    juce::TextButton recordButton { "Record" };
    juce::TextButton loadHum { "Load WAV..." };
    juce::Label recordInfo { {}, "Put Vortex Forge on an audio track with your mic as input, enable monitoring, then Record." };
    juce::Label instrumentLabel { {}, "Instrument" };
    juce::ComboBox instrument;
    juce::ToggleButton quantize { "Fit to the project's tempo (1/16)" }, renderAudio { "Also render audio with AI" };
    LevelMeter meter;

    // --- shared
    ResultsList results;
    juce::Label status;
    juce::TooltipWindow tooltips { this };
    std::unique_ptr<juce::FileChooser> chooser;
    int healthCountdown = 0;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (VortexForgeEditor)
};
