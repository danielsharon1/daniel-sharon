#pragma once

#include <cstdint>
#include <string>
#include <vector>

// Cubase's own top-level windows, seen from inside the plugin (Windows only; elsewhere: nothing found).
namespace copilot
{
    // Titles of the visible top-level windows of this process (Cubase), e.g. "MixConsole - Untitled1".
    std::vector<std::wstring> ownWindowTitles();

    // The host's executable name and file version, e.g. "Cubase11.exe" and "11.0.41" (empty if unknown).
    std::wstring hostExecutable();
    std::wstring hostVersion();

    // Size (physical pixels), DPI and foreground state of this process's visible window with exactly this title.
    struct WindowInfo { bool found = false; int width = 0, height = 0, dpi = 96; bool foreground = false; };
    WindowInfo ownWindowInfo (const std::wstring& title);

    // The foreground window: whether it belongs to this process, its title and client size (physical pixels).
    // Cubase's plug-in selector is an untitled window of this process.
    struct ForegroundInfo { bool own = false; std::wstring title; int width = 0, height = 0; };
    ForegroundInfo foregroundInfo();

    // Input for Cubase's own dialogs (Add Track, plug-in selector). Nothing is sent unless the target is a window of
    // this process: clickOwnWindow brings that window to the front first; typeText and pressKey only act while the
    // foreground window belongs to this process, so keys can never land in another application.
    // covered: a real click would land on another window at that point (the Copilot window over the transport bar).
    enum class InputResult { sent, notFound, notCubase, unsupported, covered };
    // Click at client coordinates (pixels). realMouse = false posts the click to the window without moving the cursor;
    // true moves the cursor there, clicks, and puts it back; nothing is clicked when another window covers that point.
    InputResult clickOwnWindow (const std::wstring& title, int x, int y, bool realMouse, bool doubleClick = false, bool realDouble = false);
    // Put text into the first visible Win32 Edit inside this process's window with this title (WM_SETTEXT), and press
    // Enter in it if asked. Cubase's Name field in Add Track and its inline rename fields are such Edits.
    InputResult setEditText (const std::wstring& title, const std::wstring& text, bool pressEnter);
    // The visible Win32 child windows (class and text) of this process's window with this title: Cubase's dialogs
    // get their "Button"s and "Edit"s a moment after the dialog itself appears.
    struct ChildInfo { std::wstring cls, text; };
    std::vector<ChildInfo> ownWindowChildren (const std::wstring& title);
    // The Win32 Edit that has the keyboard focus in the GUI thread of this process's window with this title, wherever its
    // parent is: Cubase's tempo field in the transport bar opens one on a real double-click (probe P32). action "read"
    // only reads it, "set" puts text in (WM_SETTEXT) and presses Enter, "cancel" presses Escape (no change).
    struct FocusedEdit { bool found = false; std::wstring text; };
    FocusedEdit focusedEdit (const std::wstring& title, const std::wstring& action, const std::wstring& text);
    // Cubase's plug-in selector: the topmost visible, untitled, taller-than-wide top-level window of this process
    // (375x827 at 120 DPI). It can open without becoming the foreground window (the first one after Cubase starts,
    // live run 15); activate = true brings it to the front. handle identifies it, so a stale one can be told apart.
    struct PopupInfo { bool found = false, foreground = false; int width = 0, height = 0; double handle = 0; };
    PopupInfo ownPopup (bool activate);
    // Bring this process's window with exactly this title to the front (a plug-in editor Copilot just opened).
    bool activateOwnWindow (const std::wstring& title);
    // Move this process's window with exactly this title out from under the window that contains copilotHandle (the
    // Copilot editor): beside it, left or right, within that monitor's work area. Nothing moves when they don't
    // overlap (clear) or there's no room beside it (noRoom). A plug-in editor covered Copilot's input box (live run 22).
    enum class MoveResult { notFound, clear, moved, noRoom };
    MoveResult moveOutFromUnder (const std::wstring& title, void* copilotHandle);
    // Cubase's preset field in the header of a plug-in window of this process (probe 2026-12-01, live run 29): a dark box
    // (34,34,35) about 123 px wide at 125 %, between border rows (111,113,114) about 20 px apart, near the top. Found in
    // the window's own rendering (PrintWindow), so it works behind other windows. Client pixels.
    struct FieldRect { bool found = false; int left = 0, right = 0, top = 0, bottom = 0; };
    FieldRect findPresetField (const std::wstring& title);
    // The pixels (0xRRGGBB, row by row) of a box in the client area of this process's window with exactly this title, as
    // the window renders itself (PrintWindow), so it works behind other windows. At most 20000 pixels; the box is cut
    // to the client area (x, y, width, height say what was read). The metronome's state is the colour of the Click
    // button in the project window's transport bar (live run 31).
    struct ClientPixels { bool found = false; int x = 0, y = 0, width = 0, height = 0, clientWidth = 0, clientHeight = 0; std::vector<uint32_t> rgb; };
    ClientPixels clientPixels (const std::wstring& title, int x, int y, int w, int h);
    // Cubase's main menu: a real Win32 HMENU on a hidden top-level window of class "SmtgMain MenuWindowClass" (probe P41;
    // the visible menu bar is drawn). Each command item with its path ("Transport > Activate Metronome"), the key in its
    // text, and its command ID; separators, submenu headers and File > Recent Projects are left out. Its checked state
    // isn't live, so it isn't returned. IDs shift with the plug-in lists: look them up by path at run time.
    struct MenuEntry { std::wstring path, shortcut; int id = 0; };
    std::vector<MenuEntry> cubaseMenu();
    // Runs one command of that menu (WM_COMMAND posted to the menu window), only an ID the menu has right now.
    InputResult runMenuCommand (int id);
    // An item's state, read before and after asking Cubase to prepare its popups (WM_INITMENUPOPUP, nothing shown).
    // before/after are MENUITEMINFO fState (MFS_CHECKED 0x8, MFS_DISABLED 0x3), -1 when unread.
    struct MenuState { bool found = false; int before = -1, after = -1; };
    MenuState menuItemState (int id);
    // The items of the native popup menu open right now in this process (a "#32768" window, probe P43: Cubase's
    // dropdowns in Project Setup and Studio Setup are such menus): text, ID, and whether it is the current value
    // (MF_DEFAULT) or a separator / disabled. found = false when no popup is open.
    struct PopupItem { std::wstring text; int id = 0; bool current = false, separator = false, disabled = false; };
    struct PopupMenu { bool found = false; std::vector<PopupItem> items; };
    PopupMenu openPopupMenu();
    // Bring the top-level window that contains this native window (the Copilot editor) back to the front.
    bool raiseWindowOf (void* nativeHandle);
    // Close this process's window with exactly this title (WM_CLOSE). Never matches by part of a title.
    InputResult closeOwnWindow (const std::wstring& title);
    // Click a real button (Win32 class "Button") with this label inside this process's window with this title, by
    // sending it BM_CLICK: no coordinates, no foreground needed. Cubase's "Add Track" / "Cancel" are such buttons.
    InputResult pressButton (const std::wstring& title, const std::wstring& label);
    InputResult typeText (const std::wstring& text);
    // "enter", "escape", "tab", "space", "up", "down", "left", "right", "home", "end", "backspace", "delete", "f1".."f12",
    // "del", "insert", "pgup", "pgdown", "pad0".."pad9", "pad+", "pad-", "pad*", "pad/", "pad.", one character (",", "."),
    // optionally with "ctrl+" / "shift+" / "alt+" in front ("ctrl+a").
    InputResult pressKey (const std::wstring& key);
    std::wstring keyFocusInfo();

    enum class ConfirmResult { pressed, notFound, notForeground, notAllowed, unsupported };

    // Presses Enter in the visible window of this process with exactly this title, only if it is (or can be made)
    // the foreground window, so the key cannot land anywhere else. Only allowlisted dialog titles are accepted.
    ConfirmResult confirmOwnDialog (const std::wstring& title);
}
