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

    // the engine's answers are small JSON: read at most 4 MB, so another program on that port can't exhaust memory
    juce::MemoryBlock body;
    constexpr size_t limit = 4 * 1024 * 1024;
    char chunk[16384];
    for (int n; body.getSize() <= limit && (n = stream->read (chunk, (int) sizeof (chunk))) > 0;)
        body.append (chunk, (size_t) n);
    if (body.getSize() > limit)
    {
        result->setProperty ("error", "TOO_LARGE");
        return reply;
    }
    result->setProperty ("body", juce::JSON::parse (body.toString()));
    result->setProperty ("status", status);
    result->setProperty ("ok", status >= 200 && status < 300);
    return reply;
}
}
