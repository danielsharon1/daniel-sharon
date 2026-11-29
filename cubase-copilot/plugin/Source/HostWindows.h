#pragma once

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

    enum class ConfirmResult { pressed, notFound, notForeground, notAllowed, unsupported };

    // Presses Enter in the visible window of this process with exactly this title, only if it is (or can be made)
    // the foreground window, so the key cannot land anywhere else. Only allowlisted dialog titles are accepted.
    ConfirmResult confirmOwnDialog (const std::wstring& title);
}
