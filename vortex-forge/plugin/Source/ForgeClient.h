#pragma once

#include <JuceHeader.h>

/**
    Talks to the local Vortex Forge engine (http://127.0.0.1:7865).
    Requests run on a background pool; callbacks are delivered on the message
    thread, so the UI can update directly from them.
*/
class ForgeClient
{
public:
    struct Response
    {
        bool ok = false;          // transport OK and HTTP 2xx
        int httpStatus = 0;
        juce::var json;           // parsed body (may be void)
        juce::String error;       // human-readable error when !ok
    };
    using Callback = std::function<void (const Response&)>;

    explicit ForgeClient (juce::String baseUrl = "http://127.0.0.1:7865");
    ~ForgeClient();

    void get (const juce::String& path, Callback cb);
    void post (const juce::String& path, const juce::var& body, Callback cb);

    /** Polls a job every second until it is done/error; onUpdate gets every state, onDone the last. */
    void watchJob (const juce::String& jobId, Callback onUpdate, Callback onDone);

    const juce::String& getBaseUrl() const noexcept { return baseUrl; }

    /** Synchronous request, background threads only. */
    Response request (const juce::String& path, const juce::var* body) const;

private:
    void run (std::function<Response()> work, Callback cb);

    juce::String baseUrl;
    juce::ThreadPool pool { 12 };   // each watched job holds a thread until it is done
    std::shared_ptr<std::atomic<bool>> alive = std::make_shared<std::atomic<bool>> (true);

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (ForgeClient)
};
