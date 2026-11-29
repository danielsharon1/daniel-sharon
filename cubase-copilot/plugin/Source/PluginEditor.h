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

private:
    void onPageMessage (const juce::var& message);
    void emitToPage (const juce::var& message);
    static juce::var hostReply (const juce::var& message);

    static juce::WebBrowserComponent::Options makeOptions (CopilotEditor&);
    static std::optional<juce::WebBrowserComponent::Resource> getResource (const juce::String& url);

    CopilotProcessor& processor;
    juce::WebBrowserComponent web;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (CopilotEditor)
};
