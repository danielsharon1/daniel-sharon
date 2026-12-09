#!/bin/bash
# Builds Speech.cpp + SpeechService.cpp with juce_core/juce_cryptography and a whisper.cpp build, links the model into
# its place, and runs speech_service_test.cpp on two recordings.
# Usage: plugin/tests/run-speech-test.sh /path/to/JUCE /path/to/whisper.cpp(built in build/) /path/to/ggml-small-q8_0.bin HE.wav EN.wav
set -e
JUCE="$1"; W="$2"; MODEL="$3"; HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="${TMPDIR:-/tmp}/speech_service_test"
L="$W/build/bin"; [ -f "$L/libwhisper.so.1" ] || L="$W/build/src"
[ -n "$DOWNLOAD" ] || mkdir -p "$HOME/.config/CubaseCopilot/models" && [ -n "$DOWNLOAD" ] || ln -sf "$MODEL" "$HOME/.config/CubaseCopilot/models/ggml-small-q8_0.bin"
g++ -std=c++20 -O2 -w -DJUCE_GLOBAL_MODULE_SETTINGS_INCLUDED=1 -DJUCE_STANDALONE_APPLICATION=1 -DJUCE_USE_CURL=${CURL:-0} \
  -DJUCE_MODULE_AVAILABLE_juce_core=1 -DJUCE_MODULE_AVAILABLE_juce_cryptography=1 -I "$JUCE/modules" -I "$W/include" -I "$W/ggml/include" \
  "$HERE/speech_service_test.cpp" "$HERE/../Source/SpeechService.cpp" "$HERE/../Source/Speech.cpp" \
  "$JUCE/modules/juce_core/juce_core.cpp" "$JUCE/modules/juce_core/juce_core_CompilationTime.cpp" "$JUCE/modules/juce_cryptography/juce_cryptography.cpp" \
  -L"$L" -l:libwhisper.so.1 -l:libggml.so.1 -l:libggml-base.so.1 -Wl,-rpath,"$L" -o "$OUT" -lpthread -ldl ${CURL:+-lcurl}
"$OUT" "$4" "$5"
