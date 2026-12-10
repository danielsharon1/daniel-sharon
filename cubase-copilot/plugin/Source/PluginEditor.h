#pragma once

#include <juce_gui_extra/juce_gui_extra.h>
#include "PluginProcessor.h"

// The plugin window: a WebView2 page showing the Copilot chat (m1/app/Copilot.html, embedded).
// A script injected before the page replaces Web MIDI with the plugin's own MIDI bridge,
// so the page works unchanged inside Cubase.
class CopilotEditor final : public juce::AudioProcessorEditor
{
public:
    explicit CopilotEditor (CopilotProcessor&);
    ~CopilotEditor() override;

    void resized() override;
    // The keyboard into the page: the web view's own component takes the focus, which makes JUCE call WebView2's
    // MoveFocus (the WebBrowserComponent itself doesn't want focus, so grabbing it reached nothing)
    void focusWebView();

private:
    void onPageMessage (const juce::var& message);
    void emitToPage (const juce::var& message);
    static juce::var hostReply (const juce::var& message);

    static juce::WebBrowserComponent::Options makeOptions (CopilotEditor&);
    static std::optional<juce::WebBrowserComponent::Resource> getResource (const juce::String& url);

    CopilotProcessor& processor;
    // The view only ever shows Copilot's own page: native features are offered to every page it loads, so a link,
    // a dropped file or injected script must not take it elsewhere (security review 2026-12-09).
    struct CopilotWeb : juce::WebBrowserComponent
    {
        using juce::WebBrowserComponent::WebBrowserComponent;
        bool pageAboutToLoad (const juce::String& url) override { return url.startsWith (getResourceProviderRoot()); }
    };
    CopilotWeb web;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (CopilotEditor)
};
