#include "PluginEditor.h"

namespace
{
const auto kBg      = juce::Colour (0xff12121a);
const auto kPanel   = juce::Colour (0xff1c1c28);
const auto kAccent  = juce::Colour (0xff8a5cff);
const auto kText    = juce::Colour (0xffe8e6f0);
const auto kDim     = juce::Colour (0xff9a97a8);
const auto kError   = juce::Colour (0xffff6b6b);

const char* kGenres[] = { "psytrance", "progressive psytrance", "dark psytrance", "goa trance", "uplifting trance",
                          "melodic techno", "techno", "progressive house", "house", "drum and bass", "ambient",
                          "pop", "hip hop", "rock", "mizrahi" };
const char* kInstruments[] = { "trumpet", "saxophone", "violin", "cello", "strings", "flute", "clarinet", "trombone",
                               "french horn", "piano", "electric piano", "acoustic guitar", "electric guitar", "bass",
                               "synth bass", "synth lead", "pad", "choir", "sitar", "oud" };

const char* kSongTemplate =
    "Intro:\n\nVerse:\nfirst line\nsecond line\n\nPre-Chorus:\nline\n\nChorus:\nhook line\nhook line\n\n"
    "Verse:\nline\nline\n\nChorus:\nhook line\n\nBridge:\nline\n\nChorus:\nhook line\n\nOutro:\n";

void styleEditor (juce::TextEditor& e, bool multiLine, const juce::String& hint)
{
    e.setMultiLine (multiLine, true);
    e.setReturnKeyStartsNewLine (multiLine);
    e.setTextToShowWhenEmpty (hint, kDim);
    e.setColour (juce::TextEditor::backgroundColourId, kPanel);
    e.setColour (juce::TextEditor::textColourId, kText);
    e.setColour (juce::TextEditor::outlineColourId, kPanel.brighter (0.2f));
    e.setColour (juce::TextEditor::focusedOutlineColourId, kAccent);
}

juce::String jobTitle (const juce::String& s)
{
    return s.length() > 40 ? s.substring (0, 40) + "..." : s;
}
} // namespace

//==============================================================================
class ResultsList::Row : public juce::Component
{
public:
    void set (const ForgeResultItem& it, bool sel) { item = it; selected = sel; repaint(); }

    void paint (juce::Graphics& g) override
    {
        auto r = getLocalBounds().reduced (4, 2);
        g.setColour (selected ? kAccent.withAlpha (0.25f) : kPanel);
        g.fillRoundedRectangle (r.toFloat(), 4.0f);
        g.setColour (kText);
        g.setFont (juce::FontOptions (14.0f));
        g.drawText (item.title, r.reduced (8, 0).removeFromLeft (r.getWidth() * 2 / 3), juce::Justification::centredLeft, true);
        g.setColour (item.status.startsWith ("error") ? kError : kDim);
        g.setFont (juce::FontOptions (12.0f));
        g.drawText (item.file.existsAsFile() ? "drag to Cubase  |  " + item.status : item.status,
                    r.reduced (8, 0), juce::Justification::centredRight, true);
    }

    void mouseDown (const juce::MouseEvent& e) override
    {
        if (auto* lb = findParentComponentOfClass<juce::ListBox>())
            lb->selectRowsBasedOnModifierKeys (lb->getRowNumberOfComponent (this), e.mods, false);
    }

    void mouseDoubleClick (const juce::MouseEvent&) override
    {
        if (item.file.existsAsFile())
            item.file.revealToUser();
    }

    void mouseDrag (const juce::MouseEvent& e) override
    {
        // Drag the WAV/MIDI file out of the plugin onto a Cubase track or the project window.
        if (! dragging && item.file.existsAsFile() && e.getDistanceFromDragStart() > 6)
        {
            dragging = true;
            juce::DragAndDropContainer::performExternalDragDropOfFiles ({ item.file.getFullPathName() }, false, this,
                                                                        [this] { dragging = false; });
        }
    }

private:
    ForgeResultItem item;
    bool selected = false, dragging = false;
};

ResultsList::ResultsList()
{
    list.setRowHeight (30);
    list.setColour (juce::ListBox::backgroundColourId, kBg);
    addAndMakeVisible (list);
}

juce::Component* ResultsList::refreshComponentForRow (int row, bool selected, juce::Component* existing)
{
    auto* r = dynamic_cast<Row*> (existing);
    if (row >= items.size())
    {
        delete existing;
        return nullptr;
    }
    if (r == nullptr)
    {
        delete existing;
        r = new Row();
    }
    r->set (items.getReference (row), selected);
    return r;
}

void ResultsList::listBoxItemDoubleClicked (int row, const juce::MouseEvent&)
{
    if (juce::isPositiveAndBelow (row, items.size()) && items[row].file.existsAsFile())
        items[row].file.revealToUser();
}

int ResultsList::addPending (const juce::String& jobId, const juce::String& title)
{
    items.insert (0, { jobId, title, "queued", {} });
    list.updateContent();
    list.repaint();
    return 0;
}

void ResultsList::updateJob (const juce::String& jobId, const juce::String& newStatus)
{
    for (auto& it : items)
        if (it.jobId == jobId && ! it.file.existsAsFile())
            it.status = newStatus;
    list.updateContent();
    list.repaint();
}

void ResultsList::completeJob (const juce::String& jobId, const juce::Array<juce::File>& files, const juce::StringArray& labels)
{
    int index = -1;
    for (int i = 0; i < items.size(); ++i)
        if (items[i].jobId == jobId && ! items[i].file.existsAsFile())
            index = i;
    if (index < 0)
        return;
    const auto title = items[index].title;
    items.remove (index);
    for (int i = files.size(); --i >= 0;)
        items.insert (index, { jobId, title + "  -  " + labels[i], "ready", files[i] });
    list.updateContent();
    list.repaint();
}

//==============================================================================
VortexForgeEditor::VortexForgeEditor (VortexForgeProcessor& p)
    : AudioProcessorEditor (&p), processor (p), client (p.client())
{
    setOpaque (true);

    // ---------------- Create tab
    simpleMode.setRadioGroupId (1);
    advancedMode.setRadioGroupId (1);
    simpleMode.setToggleState (true, juce::dontSendNotification);
    simpleMode.onClick = advancedMode.onClick = [this] { updateModeVisibility(); };

    styleEditor (description, true, "e.g. uplifting full-on psytrance with an ethereal female vocal and acid lines");
    styleEditor (style, false, "e.g. dark melodic techno, 124 bpm, analog synths, male vocal");
    styleEditor (lyrics, true, "Intro:\n\nVerse:\nyour lines...\n\nChorus:\nyour hook...\n\nOutro:");
    lyrics.setFont (juce::FontOptions (14.0f));

    genrePreset.setTextWhenNothingSelected ("Genre preset...");
    for (int i = 0; i < (int) std::size (kGenres); ++i)
        genrePreset.addItem (kGenres[i], i + 1);
    genrePreset.onChange = [this]
    {
        auto g = genrePreset.getText();
        if (simpleMode.getToggleState())
            description.setText (description.isEmpty() ? g : description.getText() + ", " + g);
        else
            style.setText (style.isEmpty() ? g : style.getText() + ", " + g);
    };

    templateButton.onClick = [this] { lyrics.setText (kSongTemplate); };

    duration.setRange (15.0, 360.0, 5.0);
    duration.setValue (180.0);
    duration.setTextValueSuffix (" s");
    useProjectTempo.setToggleState (true, juce::dontSendNotification);
    useProjectTempo.onClick = [this] { bpm.setEnabled (! useProjectTempo.getToggleState()); };
    bpm.setRange (60.0, 200.0, 1.0);
    bpm.setValue (140.0);
    bpm.setEnabled (false);
    for (int i = 1; i <= 4; ++i)
        variations.addItem (juce::String (i) + (i == 1 ? " version" : " versions"), i);
    variations.setSelectedId (2);

    generateButton.onClick = [this] { onGenerate(); };

    for (juce::Component* c : std::initializer_list<juce::Component*> {
             &simpleMode, &advancedMode, &descLabel, &description, &styleLabel, &style, &lyricsLabel, &lyrics,
             &templateButton, &genrePreset, &durationLabel, &duration, &useProjectTempo, &bpm, &instrumental,
             &variations, &generateButton })
        createTab.addAndMakeVisible (c);

    createTab.onResize = [this]
    {
        auto r = createTab.getLocalBounds().reduced (12);
        auto top = r.removeFromTop (28);
        simpleMode.setBounds (top.removeFromLeft (90));
        advancedMode.setBounds (top.removeFromLeft (110));
        genrePreset.setBounds (top.removeFromRight (200));
        r.removeFromTop (8);

        auto bottom = r.removeFromBottom (36);
        generateButton.setBounds (bottom.removeFromRight (140));
        variations.setBounds (bottom.removeFromRight (120).reduced (6, 4));
        auto opts = r.removeFromBottom (32);
        durationLabel.setBounds (opts.removeFromLeft (55));
        duration.setBounds (opts.removeFromLeft (260));
        useProjectTempo.setBounds (opts.removeFromLeft (120));
        bpm.setBounds (opts.removeFromLeft (110));
        instrumental.setBounds (opts.removeFromLeft (120));
        r.removeFromBottom (8);

        if (simpleMode.getToggleState())
        {
            descLabel.setBounds (r.removeFromTop (22));
            description.setBounds (r);
        }
        else
        {
            styleLabel.setBounds (r.removeFromTop (22));
            style.setBounds (r.removeFromTop (30));
            r.removeFromTop (8);
            auto lh = r.removeFromTop (24);
            templateButton.setBounds (lh.removeFromRight (130));
            lyricsLabel.setBounds (lh);
            lyrics.setBounds (r);
        }
    };

    // ---------------- Remix tab
    styleEditor (remixStyle, false, "e.g. deep progressive house, 122 bpm, warm pads");
    strength.setRange (0.0, 1.0, 0.05);
    strength.setValue (0.6);
    browseSource.onClick = [this]
    {
        chooser = std::make_unique<juce::FileChooser> ("Audio to remix", juce::File(), "*.wav;*.mp3;*.flac;*.aif;*.aiff");
        chooser->launchAsync (juce::FileBrowserComponent::openMode | juce::FileBrowserComponent::canSelectFiles,
                              [this] (const juce::FileChooser& fc)
                              {
                                  if (fc.getResult().existsAsFile())
                                  {
                                      remixSource = fc.getResult();
                                      remixSourceLabel.setText ("Source: " + remixSource.getFileName(), juce::dontSendNotification);
                                  }
                              });
    };
    remixButton.onClick = [this] { onRemix(); };
    for (juce::Component* c : std::initializer_list<juce::Component*> {
             &remixSourceLabel, &browseSource, &remixStyleLabel, &remixStyle, &strengthLabel, &strength, &remixButton })
        remixTab.addAndMakeVisible (c);
    remixTab.onResize = [this]
    {
        auto r = remixTab.getLocalBounds().reduced (12);
        auto src = r.removeFromTop (60);
        browseSource.setBounds (src.removeFromRight (120).withSizeKeepingCentre (120, 30));
        remixSourceLabel.setBounds (src);
        r.removeFromTop (8);
        remixStyleLabel.setBounds (r.removeFromTop (22));
        remixStyle.setBounds (r.removeFromTop (30));
        r.removeFromTop (12);
        auto s = r.removeFromTop (30);
        strengthLabel.setBounds (s.removeFromLeft (110));
        strength.setBounds (s);
        remixButton.setBounds (r.removeFromBottom (36).removeFromRight (140));
    };

    // ---------------- Hum tab
    recordButton.setClickingTogglesState (false);
    recordButton.onClick = [this] { onRecordToggle(); };
    loadHum.onClick = [this]
    {
        chooser = std::make_unique<juce::FileChooser> ("Hummed melody", juce::File(), "*.wav");
        chooser->launchAsync (juce::FileBrowserComponent::openMode | juce::FileBrowserComponent::canSelectFiles,
                              [this] (const juce::FileChooser& fc)
                              {
                                  if (fc.getResult().existsAsFile())
                                      onConvertHum (fc.getResult());
                              });
    };
    instrument.setEditableText (true);
    for (int i = 0; i < (int) std::size (kInstruments); ++i)
        instrument.addItem (kInstruments[i], i + 1);
    instrument.setSelectedId (1);
    quantize.setToggleState (true, juce::dontSendNotification);
    recordInfo.setColour (juce::Label::textColourId, kDim);
    recordInfo.setJustificationType (juce::Justification::topLeft);
    for (juce::Component* c : std::initializer_list<juce::Component*> {
             &recordButton, &loadHum, &meter, &recordInfo, &instrumentLabel, &instrument, &quantize, &renderAudio })
        humTab.addAndMakeVisible (c);
    humTab.onResize = [this]
    {
        auto r = humTab.getLocalBounds().reduced (12);
        auto row = r.removeFromTop (40);
        recordButton.setBounds (row.removeFromLeft (140));
        row.removeFromLeft (10);
        loadHum.setBounds (row.removeFromLeft (120));
        row.removeFromLeft (16);
        meter.setBounds (row.withSizeKeepingCentre (row.getWidth(), 14));
        r.removeFromTop (8);
        recordInfo.setBounds (r.removeFromTop (44));
        auto ins = r.removeFromTop (30);
        instrumentLabel.setBounds (ins.removeFromLeft (90));
        instrument.setBounds (ins.removeFromLeft (220));
        r.removeFromTop (8);
        quantize.setBounds (r.removeFromTop (26));
        renderAudio.setBounds (r.removeFromTop (26));
    };

    // ---------------- shell
    tabs.addTab ("Create", kBg, &createTab, false);
    tabs.addTab ("Remix", kBg, &remixTab, false);
    tabs.addTab ("Hum > Instrument", kBg, &humTab, false);
    tabs.setTabBarDepth (32);
    addAndMakeVisible (tabs);
    addAndMakeVisible (results);
    status.setColour (juce::Label::textColourId, kDim);
    addAndMakeVisible (status);

    for (auto* l : { &descLabel, &styleLabel, &lyricsLabel, &durationLabel, &remixSourceLabel, &remixStyleLabel,
                     &strengthLabel, &instrumentLabel })
        l->setColour (juce::Label::textColourId, kText);

    updateModeVisibility();
    setResizable (true, true);
    setResizeLimits (640, 520, 1400, 1100);
    setSize (820, 660);
    checkEngine();
    startTimerHz (15);
}

VortexForgeEditor::~VortexForgeEditor()
{
    stopTimer();
}

void VortexForgeEditor::paint (juce::Graphics& g)
{
    g.fillAll (kBg);
}

void VortexForgeEditor::resized()
{
    auto r = getLocalBounds();
    status.setBounds (r.removeFromBottom (24).reduced (8, 0));
    results.setBounds (r.removeFromBottom (juce::jmax (140, r.getHeight() / 3)));
    tabs.setBounds (r);
}

void VortexForgeEditor::updateModeVisibility()
{
    const bool simple = simpleMode.getToggleState();
    descLabel.setVisible (simple);
    description.setVisible (simple);
    for (auto* c : std::initializer_list<juce::Component*> { &styleLabel, &style, &lyricsLabel, &lyrics, &templateButton })
        c->setVisible (! simple);
    createTab.resized();
}

void VortexForgeEditor::timerCallback()
{
    meter.level = juce::jmax (processor.inputLevel(), meter.level * 0.85f);
    meter.hot = processor.isRecording();
    if (processor.isRecording())
        recordButton.setButtonText ("Stop  " + juce::String (processor.recordedSeconds(), 1) + "s");
    else if (recordButton.getButtonText().startsWith ("Stop"))
        onRecordToggle();   // the recorder filled up and stopped itself

    if (tabs.getCurrentTabIndex() == 2)
        meter.repaint();
    if (--healthCountdown <= 0)
    {
        healthCountdown = 15 * 10;   // every 10 s
        checkEngine();
    }
}

void VortexForgeEditor::checkEngine()
{
    juce::Component::SafePointer<VortexForgeEditor> self (this);
    client.get ("/health", [self] (const ForgeClient::Response& r)
    {
        if (self == nullptr)
            return;
        if (! r.ok)
            return self->setStatus (r.error, true);
        const auto ph = r.json.getProperty ("provider_health", {});
        const bool modelOk = (bool) ph.getProperty ("ok", false);
        self->setStatus ("Engine: " + r.json.getProperty ("provider", "?").toString()
                             + (modelOk ? "  |  model ready" : "  |  model offline: " + ph.getProperty ("error", "").toString())
                             + "  |  project tempo " + juce::String (self->processor.hostBpm(), 1) + " bpm",
                         ! modelOk);
    });
}

void VortexForgeEditor::setStatus (const juce::String& text, bool isError)
{
    status.setText (text, juce::dontSendNotification);
    status.setColour (juce::Label::textColourId, isError ? kError : kDim);
}

double VortexForgeEditor::effectiveBpm() const
{
    return useProjectTempo.getToggleState() ? processor.hostBpm() : bpm.getValue();
}

void VortexForgeEditor::startJob (const juce::String& endpoint, const juce::var& body, const juce::String& title)
{
    // The model writes 48 kHz; a file at another rate than the project's plays at the wrong speed and pitch.
    if (auto* fields = body.getDynamicObject(); fields != nullptr && processor.getSampleRate() > 0)
        fields->setProperty ("sample_rate", juce::roundToInt (processor.getSampleRate()));

    juce::Component::SafePointer<VortexForgeEditor> self (this);
    client.post (endpoint, body, [self, title] (const ForgeClient::Response& r)
    {
        if (self == nullptr)
            return;
        if (! r.ok)
            return self->setStatus (r.error, true);

        const auto jobId = r.json.getProperty ("id", "").toString();
        self->results.addPending (jobId, title);

        auto finish = [self, jobId] (const ForgeClient::Response& done)
        {
            if (self == nullptr)
                return;
            const auto& job = done.json;
            if (! done.ok || job.getProperty ("status", "").toString() == "error")
            {
                const auto err = done.ok ? job.getProperty ("error", "unknown error").toString() : done.error;
                self->results.updateJob (jobId, "error: " + err);
                return self->setStatus (err, true);
            }
            const auto result = job.getProperty ("result", {});
            if (result.hasProperty ("warning"))
            {
                // Nothing was heard, so there is nothing to drag. The row keeps saying why: the status line is
                // overwritten by the next health check.
                const auto warning = result.getProperty ("warning", "").toString();
                self->results.updateJob (jobId, "error: " + warning);
                return self->setStatus (warning, true);
            }
            juce::Array<juce::File> files;
            juce::StringArray labels;
            if (auto* tracks = result.getProperty ("tracks", {}).getArray())
                for (int i = 0; i < tracks->size(); ++i)
                {
                    const auto& t = (*tracks)[i];
                    files.add (juce::File (t.getProperty ("path", "").toString()));
                    auto bpmVal = (double) t.getProperty ("bpm", 0.0);
                    labels.add ("v" + juce::String (i + 1) + (bpmVal > 0 ? "  " + juce::String (bpmVal, 0) + " bpm" : juce::String()));
                }
            if (result.hasProperty ("midi_path"))
            {
                files.add (juce::File (result.getProperty ("midi_path", "").toString()));
                labels.add ("MIDI " + result.getProperty ("instrument", "").toString() + "  " + result.getProperty ("key", "").toString());
            }
            if (result.hasProperty ("markers_midi"))
            {
                files.add (juce::File (result.getProperty ("markers_midi", "").toString()));
                labels.add ("section markers (MIDI)");
            }
            self->results.completeJob (jobId, files, labels);
            self->setStatus ("Done - drag a result onto a track in Cubase.");
        };

        if (r.json.getProperty ("status", "").toString() == "done")
            return finish (r);   // hum -> MIDI without audio render answers immediately

        self->client.watchJob (jobId,
            [self, jobId] (const ForgeClient::Response& u)
            {
                if (self != nullptr)
                    self->results.updateJob (jobId, u.json.getProperty ("message", "").toString() + " "
                                                       + juce::String ((int) ((double) u.json.getProperty ("progress", 0.0) * 100)) + "%");
            },
            finish);
    });
}

void VortexForgeEditor::onGenerate()
{
    auto* body = new juce::DynamicObject();
    const bool simple = simpleMode.getToggleState();
    body->setProperty ("mode", simple ? "simple" : "advanced");
    juce::String title;
    if (simple)
    {
        if (description.isEmpty())
            return setStatus ("Describe the track first (or pick a genre preset).", true);
        body->setProperty ("description", description.getText());
        title = description.getText();
    }
    else
    {
        if (style.isEmpty() && lyrics.isEmpty())
            return setStatus ("Enter a style, lyrics, or both.", true);
        body->setProperty ("style", style.getText());
        body->setProperty ("lyrics", lyrics.getText());
        title = style.isEmpty() ? juce::String ("custom song") : style.getText();
    }
    body->setProperty ("duration_s", duration.getValue());
    body->setProperty ("bpm", effectiveBpm());
    body->setProperty ("instrumental", instrumental.getToggleState());
    body->setProperty ("variations", variations.getSelectedId());
    startJob ("/v1/generate", juce::var (body), jobTitle (title));
}

void VortexForgeEditor::onRemix()
{
    if (! remixSource.existsAsFile())
        return setStatus ("Choose or drop the audio file to remix first.", true);
    if (remixStyle.isEmpty())
        return setStatus ("Enter the new style for the remix.", true);
    auto* body = new juce::DynamicObject();
    body->setProperty ("source_path", remixSource.getFullPathName());
    body->setProperty ("style", remixStyle.getText());
    body->setProperty ("strength", strength.getValue());
    body->setProperty ("bpm", effectiveBpm());
    body->setProperty ("variations", 2);
    startJob ("/v1/remix", juce::var (body), jobTitle ("Remix: " + remixSource.getFileNameWithoutExtension() + " > " + remixStyle.getText()));
}

void VortexForgeEditor::onRecordToggle()
{
    if (! processor.isRecording() && ! recordButton.getButtonText().startsWith ("Stop"))
    {
        processor.startRecording();
        recordButton.setButtonText ("Stop");
        setStatus ("Recording... hum your melody.");
        return;
    }
    recordButton.setButtonText ("Record");
    auto wav = processor.stopRecording();
    if (wav == juce::File())
        return setStatus ("Nothing recorded. Check the track input and monitoring.", true);
    onConvertHum (wav);
}

void VortexForgeEditor::onConvertHum (const juce::File& wav)
{
    auto* body = new juce::DynamicObject();
    body->setProperty ("audio_path", wav.getFullPathName());
    body->setProperty ("instrument", instrument.getText());
    body->setProperty ("bpm", effectiveBpm());
    body->setProperty ("quantize_grid", quantize.getToggleState() ? juce::var (0.25) : juce::var());
    body->setProperty ("render_audio", renderAudio.getToggleState());
    startJob ("/v1/hum2midi", juce::var (body), jobTitle ("Hum > " + instrument.getText()));
}

bool VortexForgeEditor::isInterestedInFileDrag (const juce::StringArray& files)
{
    return files.size() == 1 && juce::File (files[0]).hasFileExtension ("wav;mp3;flac;aif;aiff");
}

void VortexForgeEditor::filesDropped (const juce::StringArray& files, int, int)
{
    juce::File f (files[0]);
    if (tabs.getCurrentTabIndex() == 2 && f.hasFileExtension ("wav"))
        return onConvertHum (f);
    remixSource = f;
    remixSourceLabel.setText ("Source: " + f.getFileName(), juce::dontSendNotification);
    tabs.setCurrentTabIndex (1);
}
