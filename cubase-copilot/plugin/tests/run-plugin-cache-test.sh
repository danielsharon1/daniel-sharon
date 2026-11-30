#!/bin/bash
# Compiles PluginCache.cpp with juce_core only and runs plugin_cache_test.cpp against the fixtures.
# Usage: plugin/tests/run-plugin-cache-test.sh /path/to/JUCE   (JUCE 8, the version the plugin builds with)
set -e
JUCE="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="${TMPDIR:-/tmp}/plugin_cache_test"
g++ -std=c++20 -O0 -w -DJUCE_GLOBAL_MODULE_SETTINGS_INCLUDED=1 -DJUCE_STANDALONE_APPLICATION=1 -DJUCE_USE_CURL=0 \
  -DJUCE_MODULE_AVAILABLE_juce_core=1 -I "$JUCE/modules" \
  "$HERE/plugin_cache_test.cpp" "$HERE/../Source/PluginCache.cpp" "$JUCE/modules/juce_core/juce_core.cpp" "$JUCE/modules/juce_core/juce_core_CompilationTime.cpp" \
  -o "$OUT" -lpthread -ldl
"$OUT" "$HERE/../../m1/test/fixtures/cubase-settings"
