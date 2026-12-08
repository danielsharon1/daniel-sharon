#include "ForgeCall.h"

namespace copilot
{
juce::var forgeCall (const juce::String& path, const juce::String& jsonBody)
{
    auto* result = new juce::DynamicObject();
    juce::var reply (result);
    result->setProperty ("ok", false);

    // only the engine's own API: nothing the page passes can point this at another address
    if (path != "/health" && ! path.startsWith ("/v1/"))
    {
        result->setProperty ("error", "BAD_PATH");
        return reply;
    }

    const bool post = jsonBody.isNotEmpty();
    juce::URL url ("http://127.0.0.1:7865" + path);
    if (post)
        url = url.withPOSTData (jsonBody);

    int status = 0;
    const auto options = juce::URL::InputStreamOptions (post ? juce::URL::ParameterHandling::inPostData
                                                             : juce::URL::ParameterHandling::inAddress)
                             .withConnectionTimeoutMs (15000)
                             .withStatusCode (&status)
                             .withExtraHeaders (post ? "Content-Type: application/json" : "");

    const auto stream = url.createInputStream (options);
    if (stream == nullptr)
    {
        result->setProperty ("error", "NO_ENGINE");
        return reply;
    }

    result->setProperty ("body", juce::JSON::parse (stream->readEntireStreamAsString()));
    result->setProperty ("status", status);
    result->setProperty ("ok", status >= 200 && status < 300);
    return reply;
}
}
