#include "ForgeClient.h"

ForgeClient::ForgeClient (juce::String url) : baseUrl (std::move (url)) {}

ForgeClient::~ForgeClient()
{
    alive->store (false);
    pool.removeAllJobs (true, 5000);
}

ForgeClient::Response ForgeClient::request (const juce::String& path, const juce::var* body) const
{
    Response r;
    juce::URL url (baseUrl + path);
    if (body != nullptr)
        url = url.withPOSTData (juce::JSON::toString (*body, true));

    // InputStreamOptions is immutable (builder-style), so build it in one expression.
    const auto options = juce::URL::InputStreamOptions (body != nullptr ? juce::URL::ParameterHandling::inPostData
                                                                        : juce::URL::ParameterHandling::inAddress)
                             .withConnectionTimeoutMs (10000)
                             .withStatusCode (&r.httpStatus)
                             .withExtraHeaders (body != nullptr ? "Content-Type: application/json" : "");

    auto stream = url.createInputStream (options);
    if (stream == nullptr)
    {
        r.error = "Vortex Forge engine is not running at " + baseUrl + ". Start it with `vortex-forge`.";
        return r;
    }
    const auto text = stream->readEntireStreamAsString();
    r.json = juce::JSON::parse (text);
    r.ok = r.httpStatus >= 200 && r.httpStatus < 300;
    if (! r.ok)
    {
        // FastAPI errors: {"detail": "..."} or a list of validation errors
        auto detail = r.json.getProperty ("detail", {});
        if (detail.isArray() && detail.size() > 0)
            r.error = detail[0].getProperty ("msg", text).toString();
        else
            r.error = detail.isVoid() ? text.substring (0, 300) : detail.toString();
        if (r.error.isEmpty())
            r.error = "HTTP " + juce::String (r.httpStatus);
    }
    return r;
}

void ForgeClient::run (std::function<Response()> work, Callback cb)
{
    auto aliveFlag = alive;
    pool.addJob ([work = std::move (work), cb = std::move (cb), aliveFlag]
    {
        auto result = work();
        if (! aliveFlag->load())
            return;
        juce::MessageManager::callAsync ([cb, result, aliveFlag]
        {
            if (aliveFlag->load() && cb)
                cb (result);
        });
    });
}

void ForgeClient::get (const juce::String& path, Callback cb)
{
    run ([this, path] { return request (path, nullptr); }, std::move (cb));
}

void ForgeClient::post (const juce::String& path, const juce::var& body, Callback cb)
{
    run ([this, path, body] { return request (path, &body); }, std::move (cb));
}

void ForgeClient::watchJob (const juce::String& jobId, Callback onUpdate, Callback onDone)
{
    auto aliveFlag = alive;
    pool.addJob ([this, jobId, onUpdate, onDone, aliveFlag]
    {
        const auto deadline = juce::Time::getMillisecondCounter() + 30u * 60u * 1000u;
        Response last;
        while (aliveFlag->load() && juce::Time::getMillisecondCounter() < deadline)
        {
            last = request ("/v1/jobs/" + jobId, nullptr);
            const auto status = last.json.getProperty ("status", {}).toString();
            const bool finished = ! last.ok || status == "done" || status == "error";
            juce::MessageManager::callAsync ([cb = finished ? onDone : onUpdate, last, aliveFlag]
            {
                if (aliveFlag->load() && cb)
                    cb (last);
            });
            if (finished)
                return;
            juce::Thread::sleep (1000);
        }
    });
}
