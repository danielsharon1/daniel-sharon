#include "HostWindows.h"
#include "PixelSearch.h"

#include <algorithm>
#include <cstdint>
#include <cwchar>
#include <cwctype>
#include <iterator>
#include <string>
#include <thread>
#include <utility>
#include <vector>

#if defined (_WIN32)
 #ifndef NOMINMAX
  #define NOMINMAX
 #endif
 #ifndef WIN32_LEAN_AND_MEAN
  #define WIN32_LEAN_AND_MEAN
 #endif
 #include <windows.h>
 #pragma comment (lib, "version.lib")
#endif

namespace copilot
{
#if defined (_WIN32)
namespace
{
    using WindowList = std::vector<std::pair<HWND, std::wstring>>;

    BOOL CALLBACK collect (HWND window, LPARAM list)
    {
        DWORD pid = 0;
        GetWindowThreadProcessId (window, &pid);

        if (pid != GetCurrentProcessId() || ! IsWindowVisible (window))
            return TRUE;

        wchar_t title[256] {};
        if (GetWindowTextW (window, title, 256) > 0)
            reinterpret_cast<WindowList*> (list)->emplace_back (window, title);

        return TRUE;
    }

    WindowList ownWindows()
    {
        WindowList list;
        EnumWindows (collect, reinterpret_cast<LPARAM> (&list));
        return list;
    }
}

std::vector<std::wstring> ownWindowTitles()
{
    std::vector<std::wstring> titles;
    for (const auto& w : ownWindows())
        titles.push_back (w.second);
    return titles;
}

std::wstring hostExecutable()
{
    wchar_t path[MAX_PATH] {};
    if (GetModuleFileNameW (nullptr, path, MAX_PATH) == 0)
        return {};
    const std::wstring full (path);
    return full.substr (full.find_last_of (L"\\/") + 1);
}

std::wstring hostVersion()
{
    wchar_t path[MAX_PATH] {};
    if (GetModuleFileNameW (nullptr, path, MAX_PATH) == 0)
        return {};

    DWORD handle = 0;
    const DWORD size = GetFileVersionInfoSizeW (path, &handle);
    if (size == 0)
        return {};

    std::vector<unsigned char> data (size);
    if (! GetFileVersionInfoW (path, 0, size, data.data()))
        return {};

    VS_FIXEDFILEINFO* info = nullptr;
    UINT length = 0;
    if (! VerQueryValueW (data.data(), L"\\", reinterpret_cast<void**> (&info), &length) || info == nullptr)
        return {};

    return std::to_wstring (HIWORD (info->dwFileVersionMS)) + L"." + std::to_wstring (LOWORD (info->dwFileVersionMS))
         + L"." + std::to_wstring (HIWORD (info->dwFileVersionLS));
}

namespace
{
    HWND findOwn (const std::wstring& title)
    {
        HWND found = nullptr;
        for (const auto& w : ownWindows())
            if (w.second == title)
                found = w.first;
        return found;
    }

    // Cubase's windows take physical pixels; this thread may run with another DPI awareness (the plugin's), so sizes
    // and click positions are computed per-monitor aware, as Cubase sees them.
    // Declared with plain HANDLEs and looked up at run time (Windows 10 1703+), so older SDK targets still build.
    struct PhysicalPixels
    {
        using SetFn = HANDLE (WINAPI*) (HANDLE);
        SetFn set = reinterpret_cast<SetFn> (GetProcAddress (GetModuleHandleW (L"user32.dll"), "SetThreadDpiAwarenessContext"));
        HANDLE previous = set != nullptr ? set (reinterpret_cast<HANDLE> (static_cast<intptr_t> (-4))) : nullptr;   // PER_MONITOR_AWARE_V2
        ~PhysicalPixels() { if (set != nullptr && previous != nullptr) set (previous); }
    };

    bool cubaseInFront()
    {
        DWORD pid = 0;
        GetWindowThreadProcessId (GetForegroundWindow(), &pid);
        return pid == GetCurrentProcessId();
    }

    void sendKey (WORD vk, bool up)
    {
        INPUT in {};
        in.type = INPUT_KEYBOARD;
        in.ki.wVk = vk;
        // the scan code too, as a real key sends it (live, 799af98: Ctrl+Alt+L from here didn't toggle the Inspector,
        // the same keys from a real keyboard event did); arrows and the like are extended keys
        in.ki.wScan = (WORD) MapVirtualKeyW (vk, MAPVK_VK_TO_VSC);
        const bool extended = vk == VK_LEFT || vk == VK_RIGHT || vk == VK_UP || vk == VK_DOWN || vk == VK_HOME || vk == VK_END
                           || vk == VK_PRIOR || vk == VK_NEXT || vk == VK_INSERT || vk == VK_DELETE || vk == VK_DIVIDE;
        in.ki.dwFlags = (up ? KEYEVENTF_KEYUP : 0) | (extended ? KEYEVENTF_EXTENDEDKEY : 0);
        SendInput (1, &in, sizeof (INPUT));
        Sleep (15);   // modifiers seen as held before the key
    }
}

ForegroundInfo foregroundInfo()
{
    PhysicalPixels physical;
    ForegroundInfo info;
    const auto h = GetForegroundWindow();
    DWORD pid = 0;
    GetWindowThreadProcessId (h, &pid);
    info.own = h != nullptr && pid == GetCurrentProcessId();
    if (info.own)
    {
        wchar_t title[256] {};
        GetWindowTextW (h, title, 256);
        info.title = title;
        RECT r {};
        GetClientRect (h, &r);
        info.width = r.right - r.left;
        info.height = r.bottom - r.top;
    }
    return info;
}

WindowInfo ownWindowInfo (const std::wstring& title)
{
    PhysicalPixels physical;
    WindowInfo info;
    if (auto h = findOwn (title))
    {
        RECT r {};
        GetClientRect (h, &r);
        info.found = true;
        info.width = r.right - r.left;
        info.height = r.bottom - r.top;
        // GetDpiForWindow exists from Windows 10 1607; looked up at run time so older SDK targets still build.
        using DpiFn = UINT (WINAPI*) (HWND);
        static const auto dpiFn = reinterpret_cast<DpiFn> (GetProcAddress (GetModuleHandleW (L"user32.dll"), "GetDpiForWindow"));
        info.dpi = dpiFn != nullptr ? (int) dpiFn (h) : 96;
        info.foreground = GetForegroundWindow() == h;
    }
    return info;
}

InputResult clickOwnWindow (const std::wstring& title, int x, int y, bool realMouse, bool doubleClick, bool realDouble)
{
    PhysicalPixels physical;
    auto h = findOwn (title);
    if (h == nullptr)
        return InputResult::notFound;

    if (GetForegroundWindow() != h)
        SetForegroundWindow (h);

    if (! realMouse)
    {
        const auto pos = MAKELPARAM (x, y);
        PostMessageW (h, WM_MOUSEMOVE, 0, pos);
        PostMessageW (h, WM_LBUTTONDOWN, MK_LBUTTON, pos);
        PostMessageW (h, WM_LBUTTONUP, 0, pos);
        if (doubleClick)
        {
            PostMessageW (h, WM_LBUTTONDBLCLK, MK_LBUTTON, pos);
            PostMessageW (h, WM_LBUTTONUP, 0, pos);
        }
        return InputResult::sent;
    }

    if (GetForegroundWindow() != h)
        return InputResult::notCubase;

    POINT target { x, y }, saved {};
    ClientToScreen (h, &target);
    // Another window over that point (live run 33: Copilot's own window over the transport bar) would get the click.
    if (auto at = WindowFromPoint (target); at == nullptr || GetAncestor (at, GA_ROOT) != GetAncestor (h, GA_ROOT))
        return InputResult::covered;
    GetCursorPos (&saved);
    SetCursorPos (target.x, target.y);
    INPUT clicks[2] {};
    clicks[0].type = INPUT_MOUSE;
    clicks[0].mi.dwFlags = MOUSEEVENTF_LEFTDOWN;
    clicks[1] = clicks[0];
    clicks[1].mi.dwFlags = MOUSEEVENTF_LEFTUP;
    SendInput (2, clicks, sizeof (INPUT));
    // A real double-click (the Transport Bar's position display opens its editor only on one, probe 2026-12-10;
    // a single click was enough for the tempo field): the second click well inside the double-click time.
    if (realDouble)
    {
        Sleep (70);
        SendInput (2, clicks, sizeof (INPUT));
        Sleep (60);
    }
    SetCursorPos (saved.x, saved.y);
    return InputResult::sent;
}

namespace
{
    struct ButtonSearch { std::wstring label; HWND found = nullptr; };

    BOOL CALLBACK findButton (HWND child, LPARAM param)
    {
        auto& search = *reinterpret_cast<ButtonSearch*> (param);
        wchar_t cls[64] {}, label[256] {};
        GetClassNameW (child, cls, 64);
        GetWindowTextW (child, label, 256);
        std::wstring text (label);
        text.erase (std::remove (text.begin(), text.end(), L'&'), text.end());   // "&Add Track" accelerator marks
        if (_wcsicmp (cls, L"Button") == 0 && text == search.label && IsWindowVisible (child))
        {
            search.found = child;
            return FALSE;
        }
        return TRUE;
    }
}

namespace
{
    BOOL CALLBACK findEdit (HWND child, LPARAM param)
    {
        wchar_t cls[64] {};
        GetClassNameW (child, cls, 64);
        if (_wcsicmp (cls, L"Edit") == 0 && IsWindowVisible (child))
        {
            *reinterpret_cast<HWND*> (param) = child;
            return FALSE;
        }
        return TRUE;
    }
}

InputResult setEditText (const std::wstring& title, const std::wstring& text, bool pressEnter)
{
    auto h = findOwn (title);
    if (h == nullptr)
        return InputResult::notFound;

    HWND edit = nullptr;
    EnumChildWindows (h, findEdit, reinterpret_cast<LPARAM> (&edit));
    if (edit == nullptr)
        return InputResult::notFound;

    SendMessageW (edit, WM_SETTEXT, 0, reinterpret_cast<LPARAM> (text.c_str()));
    if (pressEnter)
    {
        PostMessageW (edit, WM_KEYDOWN, VK_RETURN, 0);
        PostMessageW (edit, WM_KEYUP, VK_RETURN, 0);
    }
    return InputResult::sent;
}

namespace
{
    BOOL CALLBACK collectChild (HWND child, LPARAM param)
    {
        if (! IsWindowVisible (child))
            return TRUE;
        wchar_t cls[64] {}, text[256] {};
        GetClassNameW (child, cls, 64);
        GetWindowTextW (child, text, 256);
        reinterpret_cast<std::vector<ChildInfo>*> (param)->push_back ({ cls, text });
        return TRUE;
    }
}

namespace
{
    BOOL CALLBACK collectPopup (HWND window, LPARAM list)
    {
        DWORD pid = 0;
        GetWindowThreadProcessId (window, &pid);
        if (pid != GetCurrentProcessId() || ! IsWindowVisible (window) || GetWindowTextLengthW (window) > 0)
            return TRUE;
        wchar_t cls[64] {};
        GetClassNameW (window, cls, 64);
        RECT r {};
        GetClientRect (window, &r);
        const auto w = r.right - r.left, h = r.bottom - r.top;
        if (_wcsicmp (cls, L"SteinbergWindowClass") == 0 && w >= 200 && h >= 400 && h > w)
            reinterpret_cast<std::vector<HWND>*> (list)->push_back (window);
        return TRUE;
    }
}

PopupInfo ownPopup (bool activate)
{
    PhysicalPixels physical;
    std::vector<HWND> list;
    EnumWindows (collectPopup, reinterpret_cast<LPARAM> (&list));   // top of the z-order first
    PopupInfo info;
    if (list.empty())
        return info;
    const auto h = list.front();
    RECT r {};
    GetClientRect (h, &r);
    info.found = true;
    info.width = r.right - r.left;
    info.height = r.bottom - r.top;
    info.handle = (double) reinterpret_cast<uintptr_t> (h);
    if (activate && GetForegroundWindow() != h)
    {
        BringWindowToTop (h);
        SetForegroundWindow (h);
    }
    info.foreground = GetForegroundWindow() == h;
    return info;
}

bool activateOwnWindow (const std::wstring& title)
{
    auto h = findOwn (title);
    if (h == nullptr)
        return false;
    // In front is not enough for a Ctrl combo: the keyboard focus stayed in Copilot's web view, which kept Ctrl+Alt+L
    // and Ctrl+Left, while a plain key still reached Cubase (live, daa6e6b). The focus goes to the window itself, with
    // the input queues joined for the call so SetFocus is allowed; nothing is clicked.
    const DWORD me = GetCurrentThreadId();
    const HWND fg = GetForegroundWindow();
    const DWORD fgThread = fg != nullptr ? GetWindowThreadProcessId (fg, nullptr) : 0;
    const DWORD target = GetWindowThreadProcessId (h, nullptr);
    const bool joinFg = fgThread != 0 && fgThread != me && AttachThreadInput (me, fgThread, TRUE);
    const bool joinTarget = target != 0 && target != me && target != fgThread && AttachThreadInput (me, target, TRUE);
    BringWindowToTop (h);
    SetForegroundWindow (h);
    SetFocus (h);
    if (joinTarget) AttachThreadInput (me, target, FALSE);
    if (joinFg) AttachThreadInput (me, fgThread, FALSE);
    return GetForegroundWindow() == h;
}

MoveResult moveOutFromUnder (const std::wstring& title, void* copilotHandle)
{
    PhysicalPixels physical;
    const auto h = findOwn (title);
    const auto copilot = copilotHandle != nullptr ? GetAncestor (static_cast<HWND> (copilotHandle), GA_ROOT) : nullptr;
    if (h == nullptr || copilot == nullptr || h == copilot)
        return MoveResult::notFound;

    RECT c {}, t {}, overlap {};
    GetWindowRect (copilot, &c);
    GetWindowRect (h, &t);
    if (! IntersectRect (&overlap, &c, &t))
        return MoveResult::clear;

    MONITORINFO mi { sizeof (MONITORINFO) };
    if (! GetMonitorInfoW (MonitorFromWindow (copilot, MONITOR_DEFAULTTONEAREST), &mi))
        return MoveResult::noRoom;
    const auto& work = mi.rcWork;
    const int w = t.right - t.left, gap = 8;
    int x = t.left;
    if (c.left - gap - w >= work.left)        x = c.left - gap - w;   // left of Copilot
    else if (c.right + gap + w <= work.right) x = c.right + gap;      // right of Copilot
    else                                      return MoveResult::noRoom;   // too wide to go beside it: leave it
    const int y = std::max ((int) work.top, std::min ((int) t.top, (int) work.bottom - (int) (t.bottom - t.top)));
    return SetWindowPos (h, nullptr, x, y, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE) != FALSE ? MoveResult::moved : MoveResult::noRoom;
}

namespace
{
    // The window's client area as it renders it (PrintWindow PW_CLIENTONLY | PW_RENDERFULLCONTENT), so it works behind
    // other windows: 0x00RRGGBB, top-down rows.
    bool renderClient (HWND h, std::vector<uint32_t>& all, int& w, int& fullH)
    {
        RECT rc {};
        GetClientRect (h, &rc);
        w = rc.right - rc.left; fullH = rc.bottom - rc.top;
        if (w <= 0 || fullH <= 0)
            return false;
        HDC screen = GetDC (nullptr);
        HDC mem = CreateCompatibleDC (screen);
        HBITMAP bmp = CreateCompatibleBitmap (screen, w, fullH);
        auto old = SelectObject (mem, bmp);
        const bool printed = PrintWindow (h, mem, 0x1 | 0x2) != FALSE;
        BITMAPINFO bi {};
        bi.bmiHeader.biSize = sizeof (BITMAPINFOHEADER);
        bi.bmiHeader.biWidth = w;
        bi.bmiHeader.biHeight = -fullH;   // top-down
        bi.bmiHeader.biPlanes = 1;
        bi.bmiHeader.biBitCount = 32;
        bi.bmiHeader.biCompression = BI_RGB;
        all.assign ((size_t) w * (size_t) fullH, 0);
        const bool read = printed && GetDIBits (mem, bmp, 0, (UINT) fullH, all.data(), &bi, DIB_RGB_COLORS) > 0;
        SelectObject (mem, old);
        DeleteObject (bmp);
        DeleteDC (mem);
        ReleaseDC (nullptr, screen);
        for (auto& p : all)
            p &= 0x00FFFFFF;
        return read;
    }
}

FieldRect findPresetField (const std::wstring& title)
{
    PhysicalPixels physical;
    FieldRect field;
    const auto h = findOwn (title);
    if (h == nullptr)
        return field;
    std::vector<uint32_t> all;
    int w = 0, fullH = 0;
    if (! renderClient (h, all, w, fullH) || w < 100 || fullH < 30)
        return field;
    const int ht = std::min (fullH, 80);   // the field is near the top
    std::vector<uint32_t> px (all.begin(), all.begin() + (std::ptrdiff_t) w * ht);
    const auto found = findFieldInPixels (px, w, ht);
    field.found = found.found; field.left = found.left; field.right = found.right; field.top = found.top; field.bottom = found.bottom;
    return field;
}

ClientPixels clientPixels (const std::wstring& title, int x, int y, int w, int h)
{
    PhysicalPixels physical;
    ClientPixels out;
    const auto win = findOwn (title);
    if (win == nullptr || w <= 0 || h <= 0 || (long long) w * h > 20000)
        return out;
    std::vector<uint32_t> all;
    int cw = 0, ch = 0;
    if (! renderClient (win, all, cw, ch))
        return out;
    out.clientWidth = cw; out.clientHeight = ch;
    // the part of the box inside the client area
    const int x0 = std::max (0, x), y0 = std::max (0, y), x1 = std::min (cw, x + w), y1 = std::min (ch, y + h);
    if (x1 <= x0 || y1 <= y0)
        return out;
    out.found = true;
    out.x = x0; out.y = y0; out.width = x1 - x0; out.height = y1 - y0;
    out.rgb.reserve ((size_t) out.width * (size_t) out.height);
    for (int r = y0; r < y1; ++r)
        for (int c = x0; c < x1; ++c)
            out.rgb.push_back (all[(size_t) r * (size_t) cw + (size_t) c]);
    return out;
}

namespace
{
    HWND menuWindow()
    {
        HWND found = nullptr;
        EnumWindows ([] (HWND w, LPARAM p) -> BOOL
        {
            DWORD pid = 0;
            GetWindowThreadProcessId (w, &pid);
            wchar_t cls[64] {};
            if (pid == GetCurrentProcessId() && GetClassNameW (w, cls, 64) > 0 && wcscmp (cls, L"SmtgMain MenuWindowClass") == 0 && GetMenu (w) != nullptr)
            {
                *reinterpret_cast<HWND*> (p) = w;
                return FALSE;
            }
            return TRUE;
        }, reinterpret_cast<LPARAM> (&found));
        return found;
    }

    std::wstring menuText (const std::wstring& raw)   // "Sa&ve New Version" -> "Save New Version", "&&" -> "&"
    {
        std::wstring out;
        for (size_t i = 0; i < raw.size(); ++i)
        {
            if (raw[i] == L'&') { if (i + 1 < raw.size() && raw[i + 1] == L'&') { out += L'&'; ++i; } continue; }
            out += raw[i];
        }
        while (! out.empty() && iswspace (out.back())) out.pop_back();
        return out;
    }

    void walkMenu (HMENU menu, const std::wstring& prefix, std::vector<MenuEntry>& out, int depth)
    {
        if (menu == nullptr || depth > 6)
            return;
        const int count = GetMenuItemCount (menu);
        for (int i = 0; i < count; ++i)
        {
            wchar_t buf[256] {};
            MENUITEMINFOW mi {};
            mi.cbSize = sizeof (mi);
            mi.fMask = MIIM_ID | MIIM_SUBMENU | MIIM_FTYPE | MIIM_STRING;
            mi.dwTypeData = buf;
            mi.cch = 255;
            if (! GetMenuItemInfoW (menu, (UINT) i, TRUE, &mi) || (mi.fType & MFT_SEPARATOR) != 0)
                continue;
            const std::wstring raw (buf);
            const auto tab = raw.find (L'\t');
            const auto text = menuText (raw.substr (0, tab));
            if (text.empty() || text == L"~-~")
                continue;
            const auto path = prefix.empty() ? text : prefix + L" > " + text;
            if (path == L"File > Recent Projects")
                continue;   // file names of the user's projects: neither listed nor run
            if (mi.hSubMenu != nullptr)
                walkMenu (mi.hSubMenu, path, out, depth + 1);
            else
                out.push_back ({ path, tab == std::wstring::npos ? std::wstring() : raw.substr (tab + 1), (int) mi.wID });
        }
    }
}

PopupMenu openPopupMenu()
{
    PopupMenu out;
    HWND popup = nullptr;
    EnumWindows ([] (HWND w, LPARAM p) -> BOOL
    {
        DWORD pid = 0;
        GetWindowThreadProcessId (w, &pid);
        wchar_t cls[16] {};
        if (pid == GetCurrentProcessId() && IsWindowVisible (w) && GetClassNameW (w, cls, 16) > 0 && wcscmp (cls, L"#32768") == 0)
        {
            *reinterpret_cast<HWND*> (p) = w;
            return FALSE;
        }
        return TRUE;
    }, reinterpret_cast<LPARAM> (&popup));
    if (popup == nullptr)
        return out;
    auto menu = reinterpret_cast<HMENU> (SendMessageW (popup, 0x01E1 /* MN_GETHMENU */, 0, 0));
    if (menu == nullptr)
        return out;
    out.found = true;
    const int count = GetMenuItemCount (menu);
    for (int i = 0; i < count; ++i)
    {
        wchar_t buf[256] {};
        MENUITEMINFOW mi {};
        mi.cbSize = sizeof (mi);
        mi.fMask = MIIM_ID | MIIM_STATE | MIIM_FTYPE;
        GetMenuItemInfoW (menu, (UINT) i, TRUE, &mi);
        GetMenuStringW (menu, (UINT) i, buf, 255, MF_BYPOSITION);
        PopupItem it;
        it.text = menuText (buf);
        it.id = (int) mi.wID;
        it.current = (mi.fState & MFS_DEFAULT) != 0;
        it.separator = (mi.fType & MFT_SEPARATOR) != 0;
        it.disabled = (mi.fState & MFS_DISABLED) != 0;
        out.items.push_back (it);
    }
    return out;
}

std::vector<MenuEntry> cubaseMenu()
{
    std::vector<MenuEntry> out;
    if (auto w = menuWindow())
        walkMenu (GetMenu (w), {}, out, 0);
    return out;
}

namespace
{
    // The chain of popups (outermost first, with each one's position in its parent) that holds the item `id`.
    bool menuChain (HMENU menu, int id, std::vector<std::pair<HMENU, int>>& chain, int depth)
    {
        if (menu == nullptr || depth > 6)
            return false;
        const int count = GetMenuItemCount (menu);
        for (int i = 0; i < count; ++i)
        {
            MENUITEMINFOW mi {};
            mi.cbSize = sizeof (mi);
            mi.fMask = MIIM_ID | MIIM_SUBMENU;
            if (! GetMenuItemInfoW (menu, (UINT) i, TRUE, &mi))
                continue;
            if (mi.hSubMenu != nullptr)
            {
                chain.push_back ({ mi.hSubMenu, i });
                if (menuChain (mi.hSubMenu, id, chain, depth + 1))
                    return true;
                chain.pop_back();
            }
            else if ((int) mi.wID == id)
                return true;
        }
        return false;
    }

    int itemState (HMENU parent, int id)
    {
        MENUITEMINFOW mi {};
        mi.cbSize = sizeof (mi);
        mi.fMask = MIIM_STATE;
        return GetMenuItemInfoW (parent, (UINT) id, FALSE, &mi) ? (int) mi.fState : -1;
    }
}

MenuState menuItemState (int id)
{
    MenuState out;
    auto w = menuWindow();
    if (w == nullptr || id <= 0)
        return out;
    std::vector<std::pair<HMENU, int>> chain;
    if (! menuChain (GetMenu (w), id, chain, 0) || chain.empty())
        return out;
    const auto parent = chain.back().first;
    out.found = true;
    out.before = itemState (parent, id);
    // Probe P41: the HMENU's state is stale until Cubase prepares the popup. A menu that opens sends WM_INITMENUPOPUP
    // for each level; sending the same (nothing is shown, nothing runs) asks Cubase to refresh checks and greys.
    for (const auto& [sub, pos] : chain)
        SendMessageW (w, WM_INITMENUPOPUP, reinterpret_cast<WPARAM> (sub), MAKELPARAM (pos, FALSE));
    out.after = itemState (parent, id);
    for (auto it = chain.rbegin(); it != chain.rend(); ++it)
        SendMessageW (w, WM_UNINITMENUPOPUP, reinterpret_cast<WPARAM> (it->first), 0);
    return out;
}

InputResult runMenuCommand (int id)
{
    auto w = menuWindow();
    if (w == nullptr)
        return InputResult::notFound;
    const auto items = cubaseMenu();
    if (id <= 0 || std::none_of (items.begin(), items.end(), [id] (const MenuEntry& e) { return e.id == id; }))
        return InputResult::notFound;
    PostMessageW (w, WM_COMMAND, MAKEWPARAM (id, 0), 0);
    return InputResult::sent;
}

bool raiseWindowOf (void* nativeHandle)
{
    auto root = nativeHandle != nullptr ? GetAncestor (static_cast<HWND> (nativeHandle), GA_ROOT) : nullptr;
    if (root == nullptr)
        return false;
    BringWindowToTop (root);
    const bool fg = SetForegroundWindow (root) != FALSE;
    // The keyboard into the web view itself (live, 57c74da: after a reply the next key went to Cubase as a key
    // command, "T" opened Add Track). The page's own window, Chromium's render widget, is in WebView2's process: its
    // input queue is joined for SetFocus.
    struct Find { HWND render = nullptr, widget = nullptr; } f;
    EnumChildWindows (root, [] (HWND w, LPARAM lp) -> BOOL {
        auto* f = reinterpret_cast<Find*> (lp);
        wchar_t cls[64] {};
        GetClassNameW (w, cls, 64);
        if (wcscmp (cls, L"Chrome_RenderWidgetHostHWND") == 0 && f->render == nullptr && IsWindowVisible (w)) f->render = w;
        else if (wcsncmp (cls, L"Chrome_WidgetWin_", 17) == 0 && f->widget == nullptr && IsWindowVisible (w)) f->widget = w;
        return TRUE;
    }, reinterpret_cast<LPARAM> (&f));
    if (const HWND target = f.render != nullptr ? f.render : f.widget)
    {
        const DWORD me = GetCurrentThreadId(), other = GetWindowThreadProcessId (target, nullptr);
        const bool joined = other != me && AttachThreadInput (me, other, TRUE);
        SetFocus (target);
        if (joined) AttachThreadInput (me, other, FALSE);
    }
    return fg;
}

FocusedEdit focusedEdit (const std::wstring& title, const std::wstring& action, const std::wstring& text)
{
    FocusedEdit out;
    const auto h = findOwn (title);
    if (h == nullptr)
        return out;
    GUITHREADINFO gi {};
    gi.cbSize = sizeof (gi);
    if (! GetGUIThreadInfo (GetWindowThreadProcessId (h, nullptr), &gi) || gi.hwndFocus == nullptr)
        return out;
    wchar_t cls[64] {};
    GetClassNameW (gi.hwndFocus, cls, 64);
    if (_wcsicmp (cls, L"Edit") != 0)
        return out;
    DWORD pid = 0;
    GetWindowThreadProcessId (gi.hwndFocus, &pid);
    if (pid != GetCurrentProcessId())
        return out;
    out.found = true;
    wchar_t current[256] {};
    GetWindowTextW (gi.hwndFocus, current, 256);
    out.text = current;
    if (action == L"set")
    {
        SendMessageW (gi.hwndFocus, WM_SETTEXT, 0, reinterpret_cast<LPARAM> (text.c_str()));
        PostMessageW (gi.hwndFocus, WM_KEYDOWN, VK_RETURN, 0);
        PostMessageW (gi.hwndFocus, WM_KEYUP, VK_RETURN, 0);
    }
    else if (action == L"cancel")
    {
        PostMessageW (gi.hwndFocus, WM_KEYDOWN, VK_ESCAPE, 0);
        PostMessageW (gi.hwndFocus, WM_KEYUP, VK_ESCAPE, 0);
    }
    return out;
}

std::vector<ChildInfo> ownWindowChildren (const std::wstring& title)
{
    std::vector<ChildInfo> children;
    if (auto h = findOwn (title))
        EnumChildWindows (h, collectChild, reinterpret_cast<LPARAM> (&children));
    return children;
}

InputResult closeOwnWindow (const std::wstring& title)
{
    auto h = findOwn (title);
    if (h == nullptr)
        return InputResult::notFound;
    PostMessageW (h, WM_CLOSE, 0, 0);
    return InputResult::sent;
}

InputResult pressButton (const std::wstring& title, const std::wstring& label)
{
    auto h = findOwn (title);
    if (h == nullptr)
        return InputResult::notFound;

    ButtonSearch search { label };
    EnumChildWindows (h, findButton, reinterpret_cast<LPARAM> (&search));
    if (search.found == nullptr)
        return InputResult::notFound;

    PostMessageW (search.found, BM_CLICK, 0, 0);
    return InputResult::sent;
}

InputResult typeText (const std::wstring& text)
{
    if (! cubaseInFront())
        return InputResult::notCubase;

    std::vector<INPUT> keys;
    for (const auto ch : text)
    {
        INPUT in {};
        in.type = INPUT_KEYBOARD;
        in.ki.wScan = ch;
        in.ki.dwFlags = KEYEVENTF_UNICODE;
        keys.push_back (in);
        in.ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;
        keys.push_back (in);
    }
    if (! keys.empty())
        SendInput ((UINT) keys.size(), keys.data(), sizeof (INPUT));
    return InputResult::sent;
}

// Which window holds the keyboard right now, for the log: the foreground window's title and class, and the focused
// window's class (from that window's input queue), and whether that is inside the foreground window
std::wstring keyFocusInfo()
{
    wchar_t title[200] {}, fgClass[100] {}, focusClass[100] {};
    const HWND fg = GetForegroundWindow();
    if (fg != nullptr) { GetWindowTextW (fg, title, 199); GetClassNameW (fg, fgClass, 99); }
    GUITHREADINFO gi {}; gi.cbSize = sizeof (gi);
    HWND focus = nullptr;
    if (fg != nullptr && GetGUIThreadInfo (GetWindowThreadProcessId (fg, nullptr), &gi)) focus = gi.hwndFocus;
    if (focus != nullptr) GetClassNameW (focus, focusClass, 99);
    std::wstring r = L"fg=\"" + std::wstring (title) + L"\" [" + fgClass + L"] focus=[" + focusClass + L"]";
    r += focus == nullptr ? L" (none)" : (focus == fg || IsChild (fg, focus)) ? L" inside" : L" OUTSIDE";
    return r;
}

InputResult pressKey (const std::wstring& key)
{
    static const std::pair<const wchar_t*, WORD> names[] = {
        { L"enter", VK_RETURN }, { L"escape", VK_ESCAPE }, { L"tab", VK_TAB }, { L"space", VK_SPACE },
        { L"up", VK_UP }, { L"down", VK_DOWN }, { L"left", VK_LEFT }, { L"right", VK_RIGHT },
        { L"home", VK_HOME }, { L"end", VK_END }, { L"backspace", VK_BACK }, { L"delete", VK_DELETE },
        { L"f1", VK_F1 }, { L"f2", VK_F2 }, { L"f3", VK_F3 }, { L"f4", VK_F4 }, { L"f5", VK_F5 }, { L"f6", VK_F6 },
        { L"f7", VK_F7 }, { L"f8", VK_F8 }, { L"f9", VK_F9 }, { L"f10", VK_F10 }, { L"f11", VK_F11 }, { L"f12", VK_F12 },
        { L"del", VK_DELETE }, { L"insert", VK_INSERT }, { L"pgup", VK_PRIOR }, { L"pgdown", VK_NEXT }, { L"return", VK_RETURN },
        { L"pad0", VK_NUMPAD0 }, { L"pad1", VK_NUMPAD1 }, { L"pad2", VK_NUMPAD2 }, { L"pad3", VK_NUMPAD3 }, { L"pad4", VK_NUMPAD4 },
        { L"pad5", VK_NUMPAD5 }, { L"pad6", VK_NUMPAD6 }, { L"pad7", VK_NUMPAD7 }, { L"pad8", VK_NUMPAD8 }, { L"pad9", VK_NUMPAD9 },
        { L"pad+", VK_ADD }, { L"pad-", VK_SUBTRACT }, { L"pad*", VK_MULTIPLY }, { L"pad/", VK_DIVIDE }, { L"pad.", VK_DECIMAL } };

    static const std::pair<const wchar_t*, WORD> modifierNames[] = { { L"ctrl+", VK_CONTROL }, { L"shift+", VK_SHIFT }, { L"alt+", VK_MENU } };

    std::wstring rest = key;
    std::vector<WORD> modifiers;
    for (bool more = true; more; )   // in any order: "alt+shift+1"
    {
        more = false;
        for (const auto& m : modifierNames)
        {
            const std::wstring prefix (m.first);
            if (rest.size() > prefix.size() && rest.rfind (prefix, 0) == 0) { modifiers.push_back (m.second); rest = rest.substr (prefix.size()); more = true; }
        }
    }

    WORD vk = 0;
    for (const auto& n : names)
        if (rest == n.first)
            vk = n.second;
    if (vk == 0 && rest.size() == 1 && iswalnum (rest[0]))
        vk = (WORD) towupper (rest[0]);
    if (vk == 0 && rest.size() == 1)   // "," "." "-": the key that types it on this keyboard layout, without its modifiers
    {
        const SHORT scan = VkKeyScanW (rest[0]);
        if (scan != -1 && (scan >> 8) == 0) vk = (WORD) (scan & 0xFF);
    }
    if (vk == 0)
        return InputResult::unsupported;

    if (! cubaseInFront())
        return InputResult::notCubase;

    // From another thread, the modifiers held while Cubase's thread (this one) takes the key: sent from here, all of it
    // was queued before Cubase read any, so by then Ctrl and Alt were up again, and Ctrl+Left arrived as a plain Left
    // (the event deselected) and Ctrl+Alt+L did nothing (live, 57c74da; a real keyboard event with the keys held worked)
    std::thread ([modifiers, vk]
    {
        for (auto m : modifiers) { sendKey (m, false); Sleep (30); }
        sendKey (vk, false);
        Sleep (80);
        sendKey (vk, true);
        Sleep (30);
        for (auto it = modifiers.rbegin(); it != modifiers.rend(); ++it) sendKey (*it, true);
    }).detach();
    return InputResult::sent;
}

ConfirmResult confirmOwnDialog (const std::wstring& title)
{
    // Cubase 11 opens this dialog for the "Add Track" User Commands; its default button is "Add Track".
    static const wchar_t* const allowed[] = { L"Add Track" };

    if (std::none_of (std::begin (allowed), std::end (allowed), [&] (const wchar_t* a) { return title == a; }))
        return ConfirmResult::notAllowed;

    HWND dialog = nullptr;
    for (const auto& w : ownWindows())
        if (w.second == title)
            dialog = w.first;

    if (dialog == nullptr)
        return ConfirmResult::notFound;

    if (GetForegroundWindow() != dialog)
        SetForegroundWindow (dialog);

    if (GetForegroundWindow() != dialog)
        return ConfirmResult::notForeground;

    INPUT keys[2] {};
    keys[0].type = INPUT_KEYBOARD;
    keys[0].ki.wVk = VK_RETURN;
    keys[1] = keys[0];
    keys[1].ki.dwFlags = KEYEVENTF_KEYUP;
    SendInput (2, keys, sizeof (INPUT));
    return ConfirmResult::pressed;
}
#else
std::vector<std::wstring> ownWindowTitles() { return {}; }
std::wstring hostExecutable() { return {}; }
std::wstring hostVersion() { return {}; }
WindowInfo ownWindowInfo (const std::wstring&) { return {}; }
ForegroundInfo foregroundInfo() { return {}; }
PopupInfo ownPopup (bool) { return {}; }
MoveResult moveOutFromUnder (const std::wstring&, void*) { return MoveResult::notFound; }
FieldRect findPresetField (const std::wstring&) { return {}; }
ClientPixels clientPixels (const std::wstring&, int, int, int, int) { return {}; }
bool activateOwnWindow (const std::wstring&) { return false; }
InputResult clickOwnWindow (const std::wstring&, int, int, bool, bool, bool) { return InputResult::unsupported; }
InputResult setEditText (const std::wstring&, const std::wstring&, bool) { return InputResult::unsupported; }
InputResult closeOwnWindow (const std::wstring&) { return InputResult::unsupported; }
std::vector<ChildInfo> ownWindowChildren (const std::wstring&) { return {}; }
FocusedEdit focusedEdit (const std::wstring&, const std::wstring&, const std::wstring&) { return {}; }
bool raiseWindowOf (void*) { return false; }
std::vector<MenuEntry> cubaseMenu() { return {}; }
PopupMenu openPopupMenu() { return {}; }
InputResult runMenuCommand (int) { return InputResult::unsupported; }
MenuState menuItemState (int) { return {}; }
InputResult pressButton (const std::wstring&, const std::wstring&) { return InputResult::unsupported; }
InputResult typeText (const std::wstring&) { return InputResult::unsupported; }
InputResult pressKey (const std::wstring&) { return InputResult::unsupported; }
std::wstring keyFocusInfo() { return {}; }
ConfirmResult confirmOwnDialog (const std::wstring&) { return ConfirmResult::unsupported; }
#endif
}
