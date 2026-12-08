#include "PluginEditor.h"

namespace
{
const auto kBg      = juce::Colour (0xff12121a);
const auto kPanel   = juce::Colour (0xff1c1c28);
const auto kAccent  = juce::Colour (0xff8a5cff);
const auto kText    = juce::Colour (0xffe8e6f0);
const auto kDim     = juce::Colour (0xff9a97a8);
const auto kError   = juce::Colour (0xffff6b6b);

constexpr double kAutoLength = 10.0;     // the bottom of the length slider: the engine chooses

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

/** Two arrows chasing each other round a circle. */
struct RemixButton : public juce::Button
{
    RemixButton() : juce::Button ("remix") { setTooltip ("Remix this track"); }

    void paintButton (juce::Graphics& g, bool over, bool down) override
    {
        const auto r = getLocalBounds().toFloat().withSizeKeepingCentre (22.0f, 22.0f);
        g.setColour (down ? kAccent : over ? kAccent.withAlpha (0.6f) : kAccent.withAlpha (0.2f));
        g.fillEllipse (r);
        g.setColour (kText);
        juce::Path arrows;
        for (int i = 0; i < 2; ++i)
        {
            const auto from = (float) i * juce::MathConstants<float>::pi + 0.5f;
            juce::Path arc;
            arc.addCentredArc (r.getCentreX(), r.getCentreY(), 6.0f, 6.0f, 0.0f, from, from + 2.5f, true);
            juce::Path arrow;
            juce::PathStrokeType (1.6f).createStrokeWithArrowheads (arrow, arc, 0.0f, 0.0f, 6.0f, 4.5f);
            arrows.addPath (arrow);
        }
        g.fillPath (arrows);
    }
};
} // namespace

//==============================================================================
class ResultsList::Row : public juce::Component
{
public:
    Row (ResultsList& l) : owner (l)
    {
        addChildComponent (remix);
        remix.onClick = [this]
        {
            if (owner.onRemix)
                owner.onRemix (item);
        };
    }

    void set (const ForgeResultItem& it, bool sel)
    {
        item = it;
        selected = sel;
        remix.setVisible (item.isAudio());
        repaint();
    }

    void resized() override { remix.setBounds (getLocalBounds().reduced (4, 2).removeFromRight (34)); }

    void paint (juce::Graphics& g) override
    {
        auto r = getLocalBounds().reduced (4, 2);
        g.setColour (selected ? kAccent.withAlpha (0.25f) : kPanel);
        g.fillRoundedRectangle (r.toFloat(), 4.0f);
        if (remix.isVisible())
            r.removeFromRight (30);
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
    ResultsList& owner;
    ForgeResultItem item;
    RemixButton remix;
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
        r = new Row (*this);
    }
    r->set (items.getReference (row), selected);
    return r;
}

void ResultsList::listBoxItemDoubleClicked (int row, const juce::MouseEvent&)
{
    if (juce::isPositiveAndBelow (row, items.size()) && items[row].file.existsAsFile())
        items[row].file.revealToUser();
}

void ResultsList::refresh()
{
    list.updateContent();
    list.repaint();
}

void ResultsList::addPending (const ForgeResultItem& item)
{
    items.insert (0, item);
    refresh();
    if (onChange)
        onChange();
}

void ResultsList::updateJob (const juce::String& jobId, const juce::String& newStatus)
{
    for (auto& it : items)
        if (it.jobId == jobId && ! it.file.existsAsFile())
            it.status = newStatus;
    refresh();
    if (newStatus.startsWith ("error") && onChange)
        onChange();
}

void ResultsList::completeJob (const juce::String& jobId, const juce::Array<Produced>& files)
{
    int index = -1;
    for (int i = 0; i < items.size(); ++i)
        if (items[i].jobId == jobId && ! items[i].file.existsAsFile())
            index = i;
    if (index < 0)
        return;
    const auto pending = items.removeAndReturn (index);
    for (int i = files.size(); --i >= 0;)
    {
        auto item = pending;
        item.title << "  -  " << files[i].label;
        item.status = "ready";
        item.file = files[i].file;
        item.bpm = files[i].bpm;
        items.insert (index, item);
    }
    refresh();
    if (onChange)
        onChange();
}

juce::String ResultsList::toJson() const
{
    juce::Array<juce::var> rows;
    for (int i = 0; i < juce::jmin (100, items.size()); ++i)
    {
        const auto& it = items.getReference (i);
        auto* o = new juce::DynamicObject();
        o->setProperty ("job", it.jobId);
        o->setProperty ("title", it.title);
        o->setProperty ("status", it.status);
        o->setProperty ("file", it.file.getFullPathName());
        o->setProperty ("style", it.style);
        o->setProperty ("lyrics", it.lyrics);
        o->setProperty ("bpm", it.bpm);
        rows.add (juce::var (o));
    }
    return juce::JSON::toString (juce::var (rows), true);
}

void ResultsList::fromJson (const juce::String& json)
{
    items.clear();
    const auto saved = juce::JSON::parse (json);
    if (auto* rows = saved.getArray())
        for (const auto& r : *rows)
        {
            ForgeResultItem it;
            it.jobId = r["job"].toString();
            it.title = r["title"].toString();
            it.status = r["status"].toString();
            if (const auto path = r["file"].toString(); path.isNotEmpty())
                it.file = juce::File (path);
            it.style = r["style"].toString();
            it.lyrics = r["lyrics"].toString();
            it.bpm = (double) r["bpm"];
            if (it.file == juce::File() || it.file.existsAsFile())
                items.add (it);
        }
    refresh();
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
    simpleMode.onClick = advancedMode.onClick = [this] { updateModeVisibility(); genreHintCountdown = 1; };

    styleEditor (description, true, "e.g. uplifting full-on psytrance with an ethereal female vocal and acid lines");
    styleEditor (style, false, "e.g. dark melodic techno, 124 bpm, analog synths, male vocal");
    styleEditor (lyrics, true, "Intro:\n\nVerse:\nyour lines...\n\nChorus:\nyour hook...\n\nOutro:");
    lyrics.setFont (juce::FontOptions (14.0f));

    genrePreset.setTextWhenNothingSelected ("Genre...");
    genrePreset.onChange = [this] { addGenreTo (genrePreset, simpleMode.getToggleState() ? description : style); };
    genreHint.setColour (juce::Label::textColourId, kAccent.brighter (0.4f));
    genreHint.setJustificationType (juce::Justification::centredRight);
    description.onTextChange = style.onTextChange = [this] { genreHintCountdown = 8; };   // half a second after typing

    templateButton.onClick = [this] { lyrics.setText (kSongTemplate); };

    duration.setRange (kAutoLength, 360.0, 5.0);
    duration.textFromValueFunction = [] (double v) { return v <= kAutoLength ? juce::String ("Auto") : juce::String (juce::roundToInt (v)) + " s"; };
    duration.valueFromTextFunction = [] (const juce::String& t) { return t.containsIgnoreCase ("auto") ? kAutoLength : t.getDoubleValue(); };
    duration.setValue (kAutoLength);
    duration.updateText();
    duration.setTooltip ("Auto: as long as the lyrics take to sing, or two minutes");
    useProjectTempo.setToggleState (true, juce::dontSendNotification);
    useProjectTempo.onClick = [this] { bpm.setEnabled (! useProjectTempo.getToggleState()); genreHintCountdown = 1; };
    bpm.setRange (60.0, 200.0, 1.0);
    bpm.setValue (140.0);
    bpm.setEnabled (false);
    for (int i = 1; i <= 4; ++i)
        variations.addItem (juce::String (i) + (i == 1 ? " version" : " versions"), i);
    variations.setSelectedId (2);

    generateButton.onClick = [this] { onGenerate(); };

    for (juce::Component* c : std::initializer_list<juce::Component*> {
             &simpleMode, &advancedMode, &descLabel, &description, &styleLabel, &style, &lyricsLabel, &lyrics,
             &templateButton, &genrePreset, &genreHint, &durationLabel, &duration, &useProjectTempo, &bpm, &instrumental,
             &variations, &generateButton })
        createTab.addAndMakeVisible (c);

    createTab.onResize = [this]
    {
        auto r = createTab.getLocalBounds().reduced (12);
        auto top = r.removeFromTop (28);
        simpleMode.setBounds (top.removeFromLeft (90));
        advancedMode.setBounds (top.removeFromLeft (110));
        genrePreset.setBounds (top.removeFromRight (160));
        genreHint.setBounds (top);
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

    // ---------------- Remix page
    styleEditor (remixStyle, false, {});
    styleEditor (remixLyrics, true, "No lyrics: the remix is instrumental. Write some here to add singing.");
    remixLyrics.setFont (juce::FontOptions (14.0f));
    remixTitle.setFont (juce::FontOptions (15.0f, juce::Font::bold));
    remixGenre.setTextWhenNothingSelected ("Genre...");
    remixGenre.onChange = [this] { addGenreTo (remixGenre, remixStyle); };
    remixChange.setRange (0.0, 1.0, 0.05);
    remixChange.setDoubleClickReturnValue (true, 0.5);
    remixKeepTempo.setTooltip ("Otherwise the remix is played at a tempo of its new genre");
    differentLabel.setJustificationType (juce::Justification::centredRight);
    for (int i = 1; i <= 4; ++i)
        remixVariations.addItem (juce::String (i) + (i == 1 ? " version" : " versions"), i);
    remixVariations.setSelectedId (2);
    remixBack.onClick = [this] { closeRemix(); };
    remixButton.onClick = [this] { onRemix(); };
    for (juce::Component* c : std::initializer_list<juce::Component*> {
             &remixBack, &remixTitle, &remixStyleLabel, &remixStyle, &remixGenre, &remixLyricsLabel, &remixLyrics,
             &closeLabel, &remixChange, &differentLabel, &remixKeepTempo, &remixVariations, &remixButton })
        remixPage.addAndMakeVisible (c);
    remixPage.onResize = [this]
    {
        auto r = remixPage.getLocalBounds().reduced (12);
        auto top = r.removeFromTop (30);
        remixBack.setBounds (top.removeFromLeft (80));
        top.removeFromLeft (10);
        remixTitle.setBounds (top);
        r.removeFromTop (8);
        remixStyleLabel.setBounds (r.removeFromTop (22));
        auto st = r.removeFromTop (30);
        remixGenre.setBounds (st.removeFromRight (160));
        st.removeFromRight (8);
        remixStyle.setBounds (st);
        r.removeFromTop (8);

        auto bottom = r.removeFromBottom (36);
        remixButton.setBounds (bottom.removeFromRight (140));
        remixVariations.setBounds (bottom.removeFromRight (120).reduced (6, 4));
        remixKeepTempo.setBounds (bottom.removeFromLeft (220));
        auto change = r.removeFromBottom (36);
        closeLabel.setBounds (change.removeFromLeft (150));
        differentLabel.setBounds (change.removeFromRight (110));
        remixChange.setBounds (change);

        remixLyricsLabel.setBounds (r.removeFromTop (22));
        remixLyrics.setBounds (r);
    };
    results.onRemix = [this] (const ForgeResultItem& item) { openRemix (item); };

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
    tabs.addTab ("Hum > Instrument", kBg, &humTab, false);
    tabs.setTabBarDepth (32);
    addAndMakeVisible (tabs);
    addChildComponent (remixPage);
    addAndMakeVisible (results);
    status.setColour (juce::Label::textColourId, kDim);
    addAndMakeVisible (status);

    for (auto* l : { &descLabel, &styleLabel, &lyricsLabel, &durationLabel, &remixTitle, &remixStyleLabel,
                     &remixLyricsLabel, &closeLabel, &differentLabel, &instrumentLabel })
        l->setColour (juce::Label::textColourId, kText);

    updateModeVisibility();
    setResizable (true, true);
    setResizeLimits (640, 520, 1400, 1100);
    setSize (820, 660);
    checkEngine();

    // What was made in this project, including what was still being made when the window closed.
    results.fromJson (processor.uiState()["results"].toString());
    results.onChange = [this] { processor.uiState().setProperty ("results", results.toJson(), nullptr); };
    for (const auto& item : results.getItems())
        if (item.isPending())
            watchJob (item.jobId);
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
    remixPage.setBounds (r);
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

    if (tabs.getCurrentContentComponent() == &humTab)
        meter.repaint();
    if (genreHintCountdown > 0 && --genreHintCountdown == 0)
        showGenreOf (simpleMode.getToggleState() ? description.getText() : style.getText());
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
        if (self->genrePreset.getNumItems() == 0)
            self->loadGenres();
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

        const auto request = r.json.getProperty ("request", {});
        ForgeResultItem item;
        item.jobId = r.json.getProperty ("id", "").toString();
        item.title = title;
        item.status = "queued";
        item.style = request.getProperty (request["mode"].toString() == "simple" ? "description" : "style", "").toString();
        item.lyrics = request.getProperty ("lyrics", "").toString();
        if (request.hasProperty ("instrument"))
            item.style = "solo " + request["instrument"].toString();
        self->results.addPending (item);

        if (r.json.getProperty ("status", "").toString() == "done")
            return self->finishJob (item.jobId, r);   // hum -> MIDI without audio render answers immediately
        self->watchJob (item.jobId);
    });
}

void VortexForgeEditor::watchJob (const juce::String& jobId)
{
    juce::Component::SafePointer<VortexForgeEditor> self (this);
    client.watchJob (jobId,
        [self, jobId] (const ForgeClient::Response& u)
        {
            if (self != nullptr)
                self->results.updateJob (jobId, u.json.getProperty ("message", "").toString() + " "
                                                   + juce::String ((int) ((double) u.json.getProperty ("progress", 0.0) * 100)) + "%");
        },
        [self, jobId] (const ForgeClient::Response& done)
        {
            if (self != nullptr)
                self->finishJob (jobId, done);
        });
}

void VortexForgeEditor::finishJob (const juce::String& jobId, const ForgeClient::Response& done)
{
    const auto& job = done.json;
    if (! done.ok || job.getProperty ("status", "").toString() == "error")
    {
        const auto err = done.ok ? job.getProperty ("error", "unknown error").toString() : done.error;
        results.updateJob (jobId, "error: " + err);
        return setStatus (err, true);
    }
    const auto result = job.getProperty ("result", {});
    if (result.hasProperty ("warning"))
    {
        // Nothing was heard, so there is nothing to drag. The row keeps saying why: the status line is
        // overwritten by the next health check.
        const auto warning = result.getProperty ("warning", "").toString();
        results.updateJob (jobId, "error: " + warning);
        return setStatus (warning, true);
    }
    juce::Array<ResultsList::Produced> files;
    if (auto* tracks = result.getProperty ("tracks", {}).getArray())
        for (int i = 0; i < tracks->size(); ++i)
        {
            const auto& t = (*tracks)[i];
            const auto trackBpm = (double) t.getProperty ("bpm", 0.0);
            files.add ({ juce::File (t.getProperty ("path", "").toString()),
                         (result.hasProperty ("midi_path") ? "WAV  AI " : "v") + juce::String (i + 1) + (trackBpm > 0 ? "  " + juce::String (trackBpm, 0) + " bpm" : juce::String()),
                         trackBpm });
        }
    if (result.hasProperty ("midi_path"))
        files.add ({ juce::File (result.getProperty ("midi_path", "").toString()), "MIDI  " + result.getProperty ("key", "").toString() });
    if (auto* wavs = result.getProperty ("wavs", {}).getArray())
        for (const auto& w : *wavs)
            files.add ({ juce::File (w["path"].toString()), "WAV  " + w["label"].toString() });
    if (result.hasProperty ("markers_midi"))
        files.add ({ juce::File (result.getProperty ("markers_midi", "").toString()), "section markers (MIDI)" });
    results.completeJob (jobId, files);
    setStatus ("Done - drag a result onto a track in Cubase.");
}

//==============================================================================
void VortexForgeEditor::loadGenres()
{
    juce::Component::SafePointer<VortexForgeEditor> self (this);
    client.get ("/v1/presets", [self] (const ForgeClient::Response& r)
    {
        auto* genres = r.json["genres"].getArray();
        if (self == nullptr || genres == nullptr || self->genrePreset.getNumItems() > 0)
            return;
        for (auto* box : { &self->genrePreset, &self->remixGenre })
        {
            juce::PopupMenu family;
            for (int i = 0; i < genres->size(); ++i)
            {
                const auto& g = genres->getReference (i);
                family.addItem (i + 1, g["name"].toString());
                if (i + 1 == genres->size() || genres->getReference (i + 1)["family"] != g["family"])
                {
                    box->getRootMenu()->addSubMenu (g["family"].toString(), family);
                    family.clear();
                }
            }
        }
    });
}

void VortexForgeEditor::addGenreTo (juce::ComboBox& box, juce::TextEditor& target)
{
    const auto genre = box.getText();
    if (box.getSelectedId() == 0)
        return;
    box.setSelectedId (0, juce::dontSendNotification);   // the same one can be picked again
    target.setText (target.isEmpty() ? genre : target.getText() + ", " + genre, true);
}

void VortexForgeEditor::showGenreOf (const juce::String& text)
{
    if (text.trim().isEmpty())
        return genreHint.setText ({}, juce::dontSendNotification);
    auto* body = new juce::DynamicObject();
    body->setProperty ("text", text);
    const bool project = useProjectTempo.getToggleState();
    body->setProperty ("project_bpm", project ? processor.hostBpm() : bpm.getValue());
    juce::Component::SafePointer<VortexForgeEditor> self (this);
    client.post ("/v1/genre", juce::var (body), [self, project] (const ForgeClient::Response& r)
    {
        if (self == nullptr || ! r.ok)
            return;
        juce::String hint;
        if (r.json.hasProperty ("name"))
            hint << r.json["name"].toString() << ", "
                 << (project ? juce::String (juce::roundToInt ((double) r.json["bpm"])) + " bpm"
                             : "usually " + r.json["bpm_range"][0].toString() + "-" + r.json["bpm_range"][1].toString() + " bpm");
        self->genreHint.setText (hint, juce::dontSendNotification);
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
    if (duration.getValue() > kAutoLength)
        body->setProperty ("duration_s", duration.getValue());
    body->setProperty (useProjectTempo.getToggleState() ? "project_bpm" : "bpm", effectiveBpm());
    body->setProperty ("instrumental", instrumental.getToggleState());
    body->setProperty ("variations", variations.getSelectedId());
    startJob ("/v1/generate", juce::var (body), jobTitle (title));
}

void VortexForgeEditor::openRemix (const ForgeResultItem& source)
{
    remixSource = source;
    remixTitle.setText ("Remix of:  " + source.title, juce::dontSendNotification);
    remixStyle.clear();
    remixStyle.setTextToShowWhenEmpty (source.style.isEmpty() ? juce::String ("e.g. deep progressive house, warm pads")
                                                              : "Same style: " + source.style, kDim);
    remixLyrics.setText (source.lyrics, false);
    remixChange.setValue (0.5, juce::dontSendNotification);
    remixKeepTempo.setToggleState (false, juce::dontSendNotification);
    tabs.setVisible (false);
    remixPage.setVisible (true);
    remixStyle.grabKeyboardFocus();
}

void VortexForgeEditor::closeRemix()
{
    remixPage.setVisible (false);
    tabs.setVisible (true);
}

void VortexForgeEditor::onRemix()
{
    if (! remixSource.file.existsAsFile())
        return setStatus ("The track's file is gone: " + remixSource.file.getFullPathName(), true);
    const auto newStyle = remixStyle.getText().trim();
    if (newStyle.isEmpty() && remixSource.style.isEmpty())
        return setStatus ("Write the new style for the remix.", true);
    auto* body = new juce::DynamicObject();
    body->setProperty ("source_path", remixSource.file.getFullPathName());
    body->setProperty ("style", newStyle.isEmpty() ? remixSource.style : newStyle);
    body->setProperty ("lyrics", remixLyrics.getText());
    body->setProperty ("strength", 1.0 - remixChange.getValue());
    body->setProperty ("keep_tempo", remixKeepTempo.getToggleState());
    if (remixSource.bpm > 0)
        body->setProperty ("bpm", remixSource.bpm);
    body->setProperty ("variations", remixVariations.getSelectedId());
    const auto original = remixSource.title.upToFirstOccurrenceOf ("  -  ", false, false)
                              .fromLastOccurrenceOf ("Remix: ", false, false).upToFirstOccurrenceOf (" > ", false, false);
    startJob ("/v1/remix", juce::var (body), "Remix: " + jobTitle (original) + (newStyle.isEmpty() ? juce::String() : " > " + jobTitle (newStyle)));
    setStatus ("Remixing...");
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
    onConvertHum (wav, processor.recordedFromBeat());
}

void VortexForgeEditor::onConvertHum (const juce::File& wav, double fromBeat)
{
    auto* body = new juce::DynamicObject();
    body->setProperty ("audio_path", wav.getFullPathName());
    body->setProperty ("instrument", instrument.getText());
    body->setProperty ("bpm", effectiveBpm());
    body->setProperty ("quantize_grid", quantize.getToggleState() ? juce::var (0.25) : juce::var());
    if (fromBeat >= 0.0)
        body->setProperty ("start_beat", fromBeat);   // hummed to the playing project: its tempo and bars are the melody's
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
    if (! remixPage.isVisible() && tabs.getCurrentContentComponent() == &humTab && f.hasFileExtension ("wav"))
        return onConvertHum (f);
    ForgeResultItem dropped;
    dropped.title = f.getFileName();
    dropped.file = f;
    openRemix (dropped);
}
