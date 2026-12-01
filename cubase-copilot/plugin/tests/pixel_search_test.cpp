// Checks findFieldInPixels (Source/PixelSearch.h) on synthetic headers drawn with the colours measured on Cubase 11.0.41
// (live run 29): header (37,40,43), field interior (34,34,35), border rows (111,113,114), ▲ edge (91,93,96).
// Build: g++ -std=c++17 pixel_search_test.cpp -o /tmp/pixel_search_test && /tmp/pixel_search_test
#include "../Source/PixelSearch.h"
#include <iostream>
#include <string>

static int failures = 0;
static void check (bool ok, const std::string& what) { std::cout << (ok ? "PASS  " : "FAIL  ") << what << "\n"; if (! ok) ++failures; }
static uint32_t rgb (int r, int g, int b) { return (uint32_t) ((r << 16) | (g << 8) | b); }

// A header `w` wide: buttons on the left, the preset field at [x0, x1] with borders at rows y0 and y1, text inside it.
static std::vector<uint32_t> header (int w, int h, int x0, int x1, int y0, int y1)
{
    std::vector<uint32_t> px ((size_t) w * h, rgb (37, 40, 43));
    auto put = [&] (int x, int y, uint32_t c) { if (x >= 0 && x < w && y >= 0 && y < h) px[(size_t) y * w + x] = c; };
    for (int b = 0; b < 6; ++b)   // power / bypass / R / W ... buttons: short borders, never 60 px
        for (int x = 10 + b * 36; x < 40 + b * 36; ++x) { put (x, y0, rgb (111, 113, 114)); put (x, y1, rgb (111, 113, 114)); }
    for (int x = x0; x <= x1; ++x) { put (x, y0, rgb (111, 113, 114)); put (x, y1, rgb (111, 113, 114)); }
    for (int y = y0 + 1; y < y1; ++y) for (int x = x0 + 1; x < x1; ++x) put (x, y, rgb (34, 34, 35));
    for (int y = y0 + 4; y < y1 - 4; ++y) for (int x = x0 + 20; x < x0 + 90; x += 3) put (x, y, rgb (210, 210, 210));   // preset name text
    for (int y = y0; y <= y1; ++y) put (x1 + 1, y, rgb (91, 93, 96));   // the ▲ button starts here
    return px;
}

int main()
{
    // 125 %: Retrologue 1145 px wide, field interior 268–390, borders at y 7 and 27 (live run 29)
    auto a = header (1145, 80, 267, 391, 7, 27);
    auto r = copilot::findFieldInPixels (a, 1145, 80);
    check (r.found && r.left == 267 && r.right == 391 && r.top == 7 && r.bottom == 27, "Retrologue at 125 %: field 267–391, rows 7–27");
    // StereoDelay 736 px wide, field 277–399
    auto b = header (736, 60, 276, 400, 7, 27);
    r = copilot::findFieldInPixels (b, 736, 60);
    check (r.found && r.left == 276 && r.right == 400, "StereoDelay at 125 %");
    // 100 %: everything 0.8×: field 98 px, rows 6 and 22
    auto c = header (916, 60, 244, 342, 6, 22);   // the buttons end at x 219
    r = copilot::findFieldInPixels (c, 916, 60);
    check (r.found && r.left == 244 && r.right == 342 && r.bottom == 22, "at 100 %: " + std::to_string (r.found) + " " + std::to_string (r.left) + "-" + std::to_string (r.right) + " rows " + std::to_string (r.top) + "-" + std::to_string (r.bottom));
    // no field (a plain header): nothing found
    std::vector<uint32_t> plain (900 * 60, rgb (37, 40, 43));
    check (! copilot::findFieldInPixels (plain, 900, 60).found, "no field in a plain header");
    // a long border line with no dark box under it (e.g. a separator) is not a field
    auto d = header (900, 60, 300, 420, 7, 27);
    for (int y = 8; y < 27; ++y) for (int x = 301; x < 420; ++x) d[(size_t) y * 900 + x] = rgb (37, 40, 43);
    check (! copilot::findFieldInPixels (d, 900, 60).found, "a border without the dark interior is not a field");
    std::cout << (failures ? "\nFAILED " : "\nall passed ") << failures << "\n";
    return failures ? 1 : 0;
}
