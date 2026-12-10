#include "PluginEditor.h"
#include "BinaryData.h"
#include "ForgeCall.h"
#include "HostWindows.h"
#include "PluginCache.h"
#include "HardwareInfo.h"
#include "SampleLibrary.h"
#include "SpeechService.h"
#include <atomic>
#include <thread>

namespace
{
    // A file or folder the page names must be on this computer's own drives: no network share (\\host\…, which would
    // send the user's Windows login hash to that host) and no device path (security review 2026-12-09).
    bool isLocalPath (const juce::String& p)
    {
        return p.length() >= 3 && juce::CharacterFunctions::isLetter (p[0]) && p[1] == ':' && (p[2] == '\\' || p[2] == '/')
            && ! p.contains ("\\\\") && ! p.contains ("//");
    }
    // MENUITEMINFO fState bits (windows.h isn't included here).
    constexpr int MFS_CHECKED_BIT = 0x8, MFS_DISABLED_BITS = 0x3;
    // Runs before the page's own scripts. Provides navigator.requestMIDIAccess backed by the
    // plugin: port lists, input callbacks and output send() all go through "copilotMidi" events.
    const char* webMidiShim = R"JS(
(function () {
  var be = window.__JUCE__ && window.__JUCE__.backend;
  if (!be) return;
  var inputs = new Map(), outputs = new Map(), waiting = [];
  function makeInput(name) {
    var port = { name: name, id: name, type: "input", state: "connected", _fn: null };
    Object.defineProperty(port, "onmidimessage", {
      get: function () { return port._fn; },
      set: function (fn) { port._fn = fn; if (fn) be.emitEvent("copilotMidi", { type: "open", port: name }); }
    });
    return port;
  }
  function makeOutput(name) {
    return { name: name, id: name, type: "output", state: "connected",
      send: function (bytes) { be.emitEvent("copilotMidi", { type: "send", port: name, bytes: Array.prototype.slice.call(bytes) }); } };
  }
  be.addEventListener("copilotMidi", function (m) {
    if (!m) return;
    if (m.type === "ports") {
      (m.inputs || []).forEach(function (n) { if (!inputs.has(n)) inputs.set(n, makeInput(n)); });
      (m.outputs || []).forEach(function (n) { if (!outputs.has(n)) outputs.set(n, makeOutput(n)); });
      var w = waiting; waiting = []; w.forEach(function (resolve) { resolve(); });
    } else if (m.type === "in") {
      var p = inputs.get(m.port);
      if (p && p._fn) p._fn({ data: new Uint8Array(m.bytes) });
    } else if (m.type === "reply") {
      var f = pending[m.id];
      if (f) { delete pending[m.id]; f(m.result || {}); }
    }
  });
  // Host features of the plugin: window.__copilotNative(type, payload) -> Promise of the reply. The types are handled in
  // CopilotEditor::onPageMessage and hostReply. Input goes only to Cubase's own windows (see HostWindows.h).
  var pending = {}, nextId = 1;
  window.__copilotNative = function (type, payload) {
    return new Promise(function (resolve) {
      var id = nextId++, msg = { type: type, id: id };
      for (var k in payload) msg[k] = payload[k];
      pending[id] = resolve;
      be.emitEvent("copilotMidi", msg);
      setTimeout(function () { if (pending[id]) { delete pending[id]; resolve({ ok: false, error: "TIMEOUT" }); } }, (payload && payload.timeout) || 3000);
    });
  };
  var access = { inputs: inputs, outputs: outputs, onstatechange: null, sysexEnabled: true };
  navigator.requestMIDIAccess = function () {
    return new Promise(function (resolve) {
      waiting.push(function () { resolve(access); });
      be.emitEvent("copilotMidi", { type: "list" });
    });
  };
  window.__COPILOT_IN_PLUGIN__ = true;
})();
)JS";

    std::vector<std::byte> toBytes (const void* data, size_t size)
    {
        const auto* p = static_cast<const std::byte*> (data);
        return { p, p + size };
    }
}

CopilotEditor::CopilotEditor (CopilotProcessor& p)
    : AudioProcessorEditor (p), processor (p), web (makeOptions (*this))
{
    addAndMakeVisible (web);
    setResizable (true, true);
    setResizeLimits (360, 480, 1200, 1600);
    setSize (440, 760);

    processor.bridge.onIncoming = [this] (const juce::var& message) { emitToPage (message); };
    web.goToURL (juce::WebBrowserComponent::getResourceProviderRoot());
}

CopilotEditor::~CopilotEditor()
{
    processor.bridge.onIncoming = nullptr;
}

void CopilotEditor::focusWebView()
{
    for (auto* child : web.getChildren())
    {
        child->setWantsKeyboardFocus (true);
        child->grabKeyboardFocus();
        return;
    }
    web.grabKeyboardFocus();
}

void CopilotEditor::resized()
{
    web.setBounds (getLocalBounds());
}

juce::WebBrowserComponent::Options CopilotEditor::makeOptions (CopilotEditor& editor)
{
    using Options = juce::WebBrowserComponent::Options;
    const auto userData = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory)
                              .getChildFile ("CubaseCopilot")
                              .getChildFile ("WebView2");

    return Options{}
        .withBackend (Options::Backend::webview2)
        .withWinWebView2Options (Options::WinWebView2{}.withUserDataFolder (userData))
        .withNativeIntegrationEnabled()
        .withKeepPageLoadedWhenBrowserIsHidden()
        .withUserScript (webMidiShim)
        .withResourceProvider ([] (const juce::String& url) { return getResource (url); })
        .withEventListener ("copilotMidi", [&editor] (juce::var message) { editor.onPageMessage (message); });
}

std::optional<juce::WebBrowserComponent::Resource> CopilotEditor::getResource (const juce::String& url)
{
    const auto path = url.fromLastOccurrenceOf ("/", false, false);

    if (path.isEmpty() || path == "index.html" || path == "Copilot.html")
        return juce::WebBrowserComponent::Resource { toBytes (BinaryData::Copilot_html, (size_t) BinaryData::Copilot_htmlSize), "text/html" };

    if (path == "config.js")
    {
        // The host's file version gives the exact Cubase version for the status line ("Cubase 11.0.41").
        const juce::String exe (copilot::hostExecutable().c_str()), version (copilot::hostVersion().c_str());
        const juce::String cubase = version.isEmpty() ? "[]"
            : "[{ \"folder\": " + juce::JSON::toString (exe) + ", \"version\": " + juce::JSON::toString (version) + " }]";
        const juce::String js = "window.COPILOT_ENV = { inPlugin: true, host: "
                              + juce::JSON::toString (juce::String (juce::PluginHostType().getHostDescription()))
                              + ", cubase: " + cubase + " };";
        const auto utf8 = js.toStdString();
        return juce::WebBrowserComponent::Resource { toBytes (utf8.data(), utf8.size()), "text/javascript" };
    }

    return std::nullopt;
}

void CopilotEditor::onPageMessage (const juce::var& message)
{
    const auto type = message["type"].toString();

    if (type == "list")
        emitToPage (processor.bridge.listPorts());
    else if (type == "open")
        processor.bridge.openInput (message["port"].toString());
    else if (type == "send")
        processor.bridge.send (message["port"].toString(), message["bytes"]);
    else if (type == "raise")
    {
        // Cubase pulls its MixConsole to the front after some actions; put the Copilot window back for the next request.
        auto* reply = new juce::DynamicObject();
        auto* result = new juce::DynamicObject();
        result->setProperty ("ok", copilot::raiseWindowOf (getPeer() != nullptr ? getPeer()->getNativeHandle() : nullptr));
        // Keys go to the chat, not to the window Cubase had active (live runs 16–17). Unfocusing first makes JUCE move
        // the keyboard focus into WebView2 again even when it believes the web view still has it.
        juce::Component::unfocusAllComponents();
        focusWebView();
        // once more when the window is active: Chromium takes the focus only then (live, a52679f: "page lacks the focus")
        juce::Component::SafePointer<CopilotEditor> safe (this);
        juce::Timer::callAfterDelay (120, [safe] { if (safe != nullptr) safe->focusWebView(); });
        reply->setProperty ("type", "reply");
        reply->setProperty ("id", message["id"]);
        reply->setProperty ("result", juce::var (result));
        emitToPage (juce::var (reply));
    }
    else if (type == "findSamples")
    {
        // a large library takes seconds to index: off the message thread, answered when done
        juce::StringArray roots, words;
        if (auto* a = message["roots"].getArray()) for (const auto& r : *a) if (isLocalPath (r.toString())) roots.add (r.toString());
        if (auto* a = message["words"].getArray()) for (const auto& w : *a) words.add (w.toString());
        const auto id = message["id"];
        const int max = (int) message.getProperty ("max", 40);
        const bool fresh = (bool) message.getProperty ("fresh", false);
        juce::Component::SafePointer<CopilotEditor> safe (this);
        std::thread ([safe, roots, words, max, id, fresh]
        {
            if (fresh)
                copilot::forgetSampleIndex();   // waits for a scan in progress: never on the message thread (Cubase's UI)
            auto result = copilot::findSamples (roots, words, max);
            juce::MessageManager::callAsync ([safe, result, id]
            {
                if (safe == nullptr)
                    return;
                auto* reply = new juce::DynamicObject();
                reply->setProperty ("type", "reply");
                reply->setProperty ("id", id);
                reply->setProperty ("result", result);
                safe->emitToPage (juce::var (reply));
            });
        }).detach();
    }
    else if (type == "forge")
    {
        // Vortex Forge's engine (ForgeCall.h); off the message thread, since it can take seconds to answer
        const auto path = message["path"].toString(), body = message["body"].toString();
        const auto id = message["id"];
        juce::Component::SafePointer<CopilotEditor> safe (this);
        std::thread ([safe, path, body, id]
        {
            auto result = copilot::forgeCall (path, body);
            juce::MessageManager::callAsync ([safe, result, id]
            {
                if (safe == nullptr)
                    return;
                // the project's sample rate, which the page asks the engine to write its audio at
                result.getDynamicObject()->setProperty ("rate", safe->processor.getSampleRate());
                auto* reply = new juce::DynamicObject();
                reply->setProperty ("type", "reply");
                reply->setProperty ("id", id);
                reply->setProperty ("result", result);
                safe->emitToPage (juce::var (reply));
            });
        }).detach();
    }
    else if (type == "speech")
    {
        // voice on this computer (SpeechService.h): status, the one-time model download, and a request to transcribe
        const auto action = message["action"].toString();
        const auto id = message["id"];
        juce::Component::SafePointer<CopilotEditor> safe (this);
        auto send = [safe] (juce::var v) { juce::MessageManager::callAsync ([safe, v] { if (safe != nullptr) safe->emitToPage (v); }); };
        auto replyTo = [id] (juce::var result)
        {
            auto* reply = new juce::DynamicObject();
            reply->setProperty ("type", "reply");
            reply->setProperty ("id", id);
            reply->setProperty ("result", result);
            return juce::var (reply);
        };
        if (action == "status")
            emitToPage (replyTo (copilot::speechStatus()));
        else if (action == "download")
        {
            // in the background, unasked, when the installer couldn't install the model; "status" reports progress
            const bool started = copilot::downloadSpeechModel (
                [] (double) {},
                [send, replyTo] (bool ok, juce::String error)
                {
                    auto* o = new juce::DynamicObject();
                    o->setProperty ("ok", ok);
                    o->setProperty ("error", error);
                    send (replyTo (juce::var (o)));
                });
            if (! started)
            {
                auto* o = new juce::DynamicObject();
                o->setProperty ("ok", false);
                o->setProperty ("error", "already downloading");
                emitToPage (replyTo (juce::var (o)));
            }
        }
        else if (action == "transcribe")
        {
            // at most 60 s of 16 kHz 16-bit audio (base64), and two requests waiting at a time
            static std::atomic<int> waiting { 0 };
            const auto pcm = message["pcm"].toString(), prompt = message["prompt"].toString().substring (0, 1000);
            if (pcm.length() > 60 * 32000 * 4 / 3 + 8 || waiting.load() >= 2)
            {
                auto* o = new juce::DynamicObject();
                o->setProperty ("ok", false);
                o->setProperty ("error", pcm.length() > 60 * 32000 * 4 / 3 + 8 ? "too long" : "busy");
                emitToPage (replyTo (juce::var (o)));
            }
            else
            {
                ++waiting;
                std::thread ([send, replyTo, pcm, prompt] { auto r = copilot::transcribeSpeech (pcm, prompt, {}); --waiting; send (replyTo (r)); }).detach();
            }
        }
    }
    else if (type == "dragFiles")
    {
        // started from a mouse-down in the chat: the drag goes on with the button still held (Windows DoDragDrop),
        // so the user drops the sound on a track in Cubase
        juce::StringArray files;
        if (auto* a = message["paths"].getArray()) for (const auto& p : *a) if (isLocalPath (p.toString()) && juce::File (p.toString()).existsAsFile()) files.add (p.toString());
        auto* result = new juce::DynamicObject();
        result->setProperty ("ok", ! files.isEmpty() && juce::DragAndDropContainer::performExternalDragDropOfFiles (files, false, this));
        auto* reply = new juce::DynamicObject();
        reply->setProperty ("type", "reply");
        reply->setProperty ("id", message["id"]);
        reply->setProperty ("result", juce::var (result));
        emitToPage (juce::var (reply));
    }
    else if (type == "preview")
    {
        auto* result = new juce::DynamicObject();
        const auto path = message["path"].toString();
        if (path.isEmpty()) { processor.stopPreview(); result->setProperty ("ok", true); }
        else result->setProperty ("ok", isLocalPath (path) && processor.startPreview (juce::File (path)));
        auto* reply = new juce::DynamicObject();
        reply->setProperty ("type", "reply");
        reply->setProperty ("id", message["id"]);
        reply->setProperty ("result", juce::var (result));
        emitToPage (juce::var (reply));
    }
    else if (type == "moveOutFromUnder")
    {
        auto* reply = new juce::DynamicObject();
        auto* result = new juce::DynamicObject();
        static const char* const names[] = { "notFound", "clear", "moved", "noRoom" };
        const auto r = copilot::moveOutFromUnder (message["title"].toString().toWideCharPointer(),
                                                  getPeer() != nullptr ? getPeer()->getNativeHandle() : nullptr);
        result->setProperty ("ok", r == copilot::MoveResult::moved || r == copilot::MoveResult::clear);
        result->setProperty ("result", names[(int) r]);
        reply->setProperty ("type", "reply");
        reply->setProperty ("id", message["id"]);
        reply->setProperty ("result", juce::var (result));
        emitToPage (juce::var (reply));
    }
    else if (type == "windows" || type == "confirmDialog" || type == "logRequest"
             || type == "windowInfo" || type == "foreground" || type == "click" || type == "type" || type == "key" || type == "button"
             || type == "setText" || type == "close" || type == "children" || type == "popup" || type == "activate" || type == "plugins" || type == "presetField" || type == "pixels" || type == "focusedEdit" || type == "menu" || type == "menuCommand" || type == "menuState" || type == "keyCommands" || type == "popupMenu"
             || type == "sampleFolders" || type == "openApp" || type == "hardware")
        emitToPage (hostReply (message));
}

juce::var CopilotEditor::hostReply (const juce::var& message)
{
    auto* result = new juce::DynamicObject();

    if (message["type"].toString() == "windows")
    {
        juce::Array<juce::var> titles;
        for (const auto& t : copilot::ownWindowTitles())
            titles.add (juce::String (t.c_str()));
        result->setProperty ("ok", true);
        result->setProperty ("titles", titles);
    }
    else if (message["type"].toString() == "windowInfo")
    {
        const auto info = copilot::ownWindowInfo (message["title"].toString().toWideCharPointer());
        result->setProperty ("ok", info.found);
        result->setProperty ("width", info.width);
        result->setProperty ("height", info.height);
        result->setProperty ("dpi", info.dpi);
        result->setProperty ("foreground", info.foreground);
    }
    else if (message["type"].toString() == "children")
    {
        juce::Array<juce::var> list;
        for (const auto& c : copilot::ownWindowChildren (message["title"].toString().toWideCharPointer()))
        {
            auto* o = new juce::DynamicObject();
            o->setProperty ("cls", juce::String (c.cls.c_str()));
            o->setProperty ("text", juce::String (c.text.c_str()));
            list.add (juce::var (o));
        }
        result->setProperty ("ok", true);
        result->setProperty ("children", list);
    }
    else if (message["type"].toString() == "popup")
    {
        const auto p = copilot::ownPopup ((bool) message["activate"]);
        result->setProperty ("ok", true);
        result->setProperty ("found", p.found);
        result->setProperty ("foreground", p.foreground);
        result->setProperty ("width", p.width);
        result->setProperty ("height", p.height);
        result->setProperty ("handle", p.handle);
    }
    else if (message["type"].toString() == "plugins")
    {
        // The plug-ins Cubase knows, from its own caches. Read once (the VST2 file is a few MB), and again when asked
        // ("refresh") and the files changed: plug-ins come and go, and Cubase rewrites its caches when it rescans.
        static juce::var cached;
        static juce::Time readAt;
        const auto steinberg = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory).getChildFile ("Steinberg");
        const auto folder = copilot::cubaseSettingsFolder (steinberg, juce::String (copilot::hostVersion().c_str()));
        juce::Time newest;
        for (const auto& f : folder.findChildFiles (juce::File::findFiles, true, "*.xml"))
            if (f.getLastModificationTime() > newest) newest = f.getLastModificationTime();
        if (cached.isVoid() || ((bool) message["refresh"] && newest > readAt))
        {
            cached = copilot::pluginCachesToVar (copilot::readPluginCaches (folder));
            readAt = juce::Time::getCurrentTime();
        }
        if (auto* obj = cached.getDynamicObject())
            for (const auto& prop : obj->getProperties())
                result->setProperty (prop.name, prop.value);
    }
    else if (message["type"].toString() == "presetField")
    {
        const auto f = copilot::findPresetField (message["title"].toString().toWideCharPointer());
        result->setProperty ("ok", f.found);
        result->setProperty ("left", f.left);
        result->setProperty ("right", f.right);
        result->setProperty ("top", f.top);
        result->setProperty ("bottom", f.bottom);
    }
    else if (message["type"].toString() == "popupMenu")
    {
        const auto pm = copilot::openPopupMenu();
        juce::Array<juce::var> items;
        for (const auto& it : pm.items)
        {
            auto* o = new juce::DynamicObject();
            o->setProperty ("text", juce::String (it.text.c_str()));
            o->setProperty ("id", it.id);
            o->setProperty ("current", it.current);
            o->setProperty ("separator", it.separator);
            o->setProperty ("disabled", it.disabled);
            items.add (juce::var (o));
        }
        result->setProperty ("ok", pm.found);
        result->setProperty ("items", items);
    }
    else if (message["type"].toString() == "hardware")
    {
        // sound cards and MIDI controllers (HardwareInfo.h); "full" adds the ASIO drivers and Cubase's device settings
        const auto steinberg = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory).getChildFile ("Steinberg");
        const auto folder = copilot::cubaseSettingsFolder (steinberg, juce::String (copilot::hostVersion().c_str()));
        const auto hw = copilot::scanHardware (folder, (bool) message["full"]);
        if (auto* obj = hw.getDynamicObject())
            for (const auto& prop : obj->getProperties())
                result->setProperty (prop.name, prop.value);
    }
    else if (message["type"].toString() == "keyCommands")
    {
        const auto steinberg = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory).getChildFile ("Steinberg");
        const auto folder = copilot::cubaseSettingsFolder (steinberg, juce::String (copilot::hostVersion().c_str()));
        const auto kc = copilot::readKeyCommands (folder);
        if (auto* obj = kc.getDynamicObject())
            for (const auto& prop : obj->getProperties())
                result->setProperty (prop.name, prop.value);
    }
    else if (message["type"].toString() == "menu")
    {
        juce::Array<juce::var> items;
        for (const auto& e : copilot::cubaseMenu())
        {
            auto* o = new juce::DynamicObject();
            o->setProperty ("path", juce::String (e.path.c_str()));
            o->setProperty ("key", juce::String (e.shortcut.c_str()));
            o->setProperty ("id", e.id);
            items.add (juce::var (o));
        }
        result->setProperty ("ok", ! items.isEmpty());
        result->setProperty ("items", items);
    }
    else if (message["type"].toString() == "menuCommand")
    {
        static const char* const names[] = { "sent", "notFound", "notCubase", "unsupported", "covered" };
        const auto r = copilot::runMenuCommand ((int) message["cmd"]);
        result->setProperty ("ok", r == copilot::InputResult::sent);
        result->setProperty ("result", names[(int) r]);
    }
    else if (message["type"].toString() == "sampleFolders")
    {
        result->setProperty ("ok", true);
        result->setProperty ("folders", copilot::knownSampleFolders());
    }
    else if (message["type"].toString() == "openApp")
    {
        // an app the user named, by its Start-menu shortcut: one match, or the one whose name is exactly what was
        // asked ("Splice" beside "Splice Bridge")
        const auto apps = copilot::findAppShortcuts (copilot::startMenuFolders(), message["name"].toString());
        juce::var pick;
        const auto key = message["name"].toString().toLowerCase().removeCharacters (" -_.");
        for (int i = 0; i < apps.size(); ++i)
            if (apps.size() == 1 || apps[i]["name"].toString().toLowerCase().removeCharacters (" -_.") == key)
                pick = apps[i];
        result->setProperty ("ok", pick.isObject() && juce::File (pick["path"].toString()).startAsProcess());
        result->setProperty ("apps", apps);
    }
    else if (message["type"].toString() == "menuState")
    {
        const auto st = copilot::menuItemState ((int) message["cmd"]);
        result->setProperty ("ok", st.found && st.after >= 0);
        result->setProperty ("before", st.before);
        result->setProperty ("after", st.after);
        result->setProperty ("checked", st.after >= 0 && (st.after & MFS_CHECKED_BIT) != 0);
        result->setProperty ("disabled", st.after >= 0 && (st.after & MFS_DISABLED_BITS) != 0);
    }
    else if (message["type"].toString() == "focusedEdit")
    {
        const auto e = copilot::focusedEdit (message["title"].toString().toWideCharPointer(), message["action"].toString().toWideCharPointer(),
                                             message["text"].toString().toWideCharPointer());
        result->setProperty ("ok", e.found);
        result->setProperty ("text", juce::String (e.text.c_str()));
    }
    else if (message["type"].toString() == "pixels")
    {
        const auto px = copilot::clientPixels (message["title"].toString().toWideCharPointer(),
                                               (int) message["x"], (int) message["y"], (int) message["w"], (int) message["h"]);
        juce::Array<juce::var> rgb;
        rgb.ensureStorageAllocated ((int) px.rgb.size());
        for (auto v : px.rgb)
            rgb.add ((int) v);
        result->setProperty ("ok", px.found);
        result->setProperty ("x", px.x);
        result->setProperty ("y", px.y);
        result->setProperty ("width", px.width);
        result->setProperty ("height", px.height);
        result->setProperty ("clientWidth", px.clientWidth);
        result->setProperty ("clientHeight", px.clientHeight);
        result->setProperty ("rgb", rgb);
    }
    else if (message["type"].toString() == "activate")
    {
        result->setProperty ("ok", copilot::activateOwnWindow (message["title"].toString().toWideCharPointer()));
    }
    else if (message["type"].toString() == "foreground")
    {
        const auto fg = copilot::foregroundInfo();
        result->setProperty ("ok", true);
        result->setProperty ("own", fg.own);
        result->setProperty ("title", juce::String (fg.title.c_str()));
        result->setProperty ("width", fg.width);
        result->setProperty ("height", fg.height);
    }
    else if (message["type"].toString() == "click" || message["type"].toString() == "type" || message["type"].toString() == "key"
             || message["type"].toString() == "button" || message["type"].toString() == "setText" || message["type"].toString() == "close")
    {
        static const char* const names[] = { "sent", "notFound", "notCubase", "unsupported", "covered" };
        const auto kind = message["type"].toString();
        const std::wstring title (message["title"].toString().toWideCharPointer());
        const std::wstring focusBefore = kind == "key" ? copilot::keyFocusInfo() : std::wstring();   // where the key will land
        const auto r = kind == "click"   ? copilot::clickOwnWindow (title, (int) message["x"], (int) message["y"], (bool) message["real"], (bool) message["double"], (bool) message["realDouble"])
                     : kind == "setText" ? copilot::setEditText (title, message["text"].toString().toWideCharPointer(), (bool) message["enter"])
                     : kind == "close"   ? copilot::closeOwnWindow (title)
                     : kind == "button"  ? copilot::pressButton (title, message["label"].toString().toWideCharPointer())
                     : kind == "type"   ? copilot::typeText (message["text"].toString().toWideCharPointer())
                                        : copilot::pressKey (message["key"].toString().toWideCharPointer());
        if (kind == "key") result->setProperty ("focus", juce::String (focusBefore.c_str()));
        result->setProperty ("ok", r == copilot::InputResult::sent);
        result->setProperty ("result", names[(int) r]);
    }
    else if (message["type"].toString() == "logRequest")
    {
        // Requests Copilot didn't understand, one JSON object per line: what the developers teach next.
        const auto file = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory)
                              .getChildFile ("CubaseCopilot").getChildFile ("requests-to-teach.jsonl");
        file.getParentDirectory().createDirectory();
        result->setProperty ("ok", file.appendText (message["line"].toString().substring (0, 4000).replaceCharacters ("\r\n", "  ") + "\n", false, false, "\n"));
        result->setProperty ("path", file.getFullPathName());
    }
    else
    {
        static const char* const names[] = { "pressed", "notFound", "notForeground", "notAllowed", "unsupported" };
        const auto r = copilot::confirmOwnDialog (message["title"].toString().toWideCharPointer());
        result->setProperty ("ok", r == copilot::ConfirmResult::pressed);
        result->setProperty ("result", names[(int) r]);
    }

    auto* reply = new juce::DynamicObject();
    reply->setProperty ("type", "reply");
    reply->setProperty ("id", message["id"]);
    reply->setProperty ("result", juce::var (result));
    return juce::var (reply);
}

void CopilotEditor::emitToPage (const juce::var& message)
{
    web.emitEventIfBrowserIsVisible ("copilotMidi", message);
}
