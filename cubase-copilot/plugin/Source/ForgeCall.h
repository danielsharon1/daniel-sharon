#pragma once

#include <juce_core/juce_core.h>

// Vortex Forge's engine: AI music on this computer, a separate program that listens on 127.0.0.1:7865 only.
// The page asks through the plugin because the engine, rightly, answers no web page (no CORS headers).
namespace copilot
{
    // GET, or POST when there is a JSON body. { ok, status, body } or { ok: false, error }. Blocks: not for the message thread.
    juce::var forgeCall (const juce::String& path, const juce::String& jsonBody);
}
