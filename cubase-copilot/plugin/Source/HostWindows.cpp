#include "HostWindows.h"

#include <algorithm>
#include <iterator>
#include <utility>

#if defined (_WIN32)
 #ifndef NOMINMAX
  #define NOMINMAX
 #endif
 #ifndef WIN32_LEAN_AND_MEAN
  #define WIN32_LEAN_AND_MEAN
 #endif
 #include <windows.h>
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
ConfirmResult confirmOwnDialog (const std::wstring&) { return ConfirmResult::unsupported; }
#endif
}
