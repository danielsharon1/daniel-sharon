#!/bin/bash
# Compiles SampleLibrary.cpp with juce_core only and runs sample_library_test.cpp.
# Usage: plugin/tests/run-sample-library-test.sh /path/to/JUCE   (JUCE 8)
set -e
JUCE="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="${TMPDIR:-/tmp}/sample_library_test"
g++ -std=c++20 -O0 -w -DJUCE_GLOBAL_MODULE_SETTINGS_INCLUDED=1 -DJUCE_STANDALONE_APPLICATION=1 -DJUCE_USE_CURL=0 \
  -DJUCE_MODULE_AVAILABLE_juce_core=1 -I "$JUCE/modules" \
  "$HERE/sample_library_test.cpp" "$HERE/../Source/SampleLibrary.cpp" "$JUCE/modules/juce_core/juce_core.cpp" "$JUCE/modules/juce_core/juce_core_CompilationTime.cpp" \
  -o "$OUT" -lpthread -ldl
"$OUT"
