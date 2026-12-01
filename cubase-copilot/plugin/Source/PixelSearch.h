#pragma once

#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <vector>

// Finding Cubase's preset field in a plug-in window's header from its pixels (no Windows calls here, so it can be tested
// anywhere: plugin/tests/pixel_search_test.cpp). Measured on Cubase 11.0.41 at 125 % (probe 2026-12-01, live run 29):
// border rows (111,113,114) about 20 px apart around a dark interior (34,34,35) about 123 px wide, header (37,40,43).
namespace copilot
{
    struct PixelRect { bool found = false; int left = 0, right = 0, top = 0, bottom = 0; };

    // px: rows of 0x00RRGGBB, `width` wide, `height` rows (only the top rows are needed).
    inline PixelRect findFieldInPixels (const std::vector<uint32_t>& px, int width, int height)
    {
        PixelRect r;
        auto near = [] (uint32_t c, int red, int green, int blue, int tol)
        {
            const int cr = (int) ((c >> 16) & 0xFF), cg = (int) ((c >> 8) & 0xFF), cb = (int) (c & 0xFF);
            return std::abs (cr - red) <= tol && std::abs (cg - green) <= tol && std::abs (cb - blue) <= tol;
        };
        auto at = [&] (int x, int y) { return px[(size_t) y * (size_t) width + (size_t) x]; };
        auto border = [&] (int x, int y) { return near (at (x, y), 111, 113, 114, 12); };
        auto dark = [&] (int x, int y) { return near (at (x, y), 34, 34, 35, 3); };   // the header (37,40,43) is close: tight
        const int minRun = std::max (60, width / 40);

        for (int y = 1; y + 12 < height; ++y)
            for (int x = 0; x < width; ++x)
            {
                if (! border (x, y))
                    continue;
                int x1 = x;
                while (x1 + 1 < width && border (x1 + 1, y))
                    ++x1;
                if (x1 - x + 1 >= minRun)
                    for (int y2 = y + 12; y2 <= std::min (height - 1, y + 30); ++y2)
                    {
                        const bool bottom = border (x + 3, y2) && border ((x + x1) / 2, y2) && border (x1 - 3, y2);
                        const int ym = (y + y2) / 2;
                        const bool inside = dark (x + 3, ym) || dark (x + 4, ym) || dark ((x + x1) / 2, ym);   // text may cover the middle
                        if (bottom && inside)
                        {
                            r.found = true; r.left = x; r.right = x1; r.top = y; r.bottom = y2;
                            return r;
                        }
                    }
                x = x1;
            }
        return r;
    }
}
