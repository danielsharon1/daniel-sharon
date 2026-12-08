cmake_minimum_required(VERSION 3.22)
project(VortexForge VERSION 0.1.0)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# JUCE: pass -DJUCE_DIR=/path/to/JUCE, or let CMake download JUCE 8.0.4.
if(DEFINED JUCE_DIR)
    add_subdirectory(${JUCE_DIR} JUCE)
else()
    include(FetchContent)
    FetchContent_Declare(JUCE GIT_REPOSITORY https://github.com/juce-framework/JUCE.git GIT_TAG 8.0.4 GIT_SHALLOW TRUE)
    FetchContent_MakeAvailable(JUCE)
endif()

juce_add_plugin(VortexForge
    COMPANY_NAME "VORTEX"
    PLUGIN_MANUFACTURER_CODE Vrtx
    PLUGIN_CODE VxFg
    PRODUCT_NAME "Vortex Forge"
    FORMATS VST3 Standalone
    IS_SYNTH FALSE
    NEEDS_MIDI_INPUT FALSE
    NEEDS_MIDI_OUTPUT FALSE
    IS_MIDI_EFFECT FALSE
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    VST3_CATEGORIES Fx Generator
    NEEDS_CURL TRUE
    COPY_PLUGIN_AFTER_BUILD FALSE)

juce_generate_juce_header(VortexForge)

target_sources(VortexForge PRIVATE
    Source/PluginProcessor.cpp
    Source/PluginEditor.cpp
    Source/ForgeClient.cpp)

target_compile_definitions(VortexForge PUBLIC
    JUCE_WEB_BROWSER=0
    JUCE_VST3_CAN_REPLACE_VST2=0
    JUCE_DISPLAY_SPLASH_SCREEN=0
    $<$<PLATFORM_ID:Linux>:JUCE_ALSA=0>
    $<$<PLATFORM_ID:Linux>:JUCE_JACK=0>)

target_link_libraries(VortexForge
    PRIVATE juce::juce_audio_utils juce::juce_audio_formats
    PUBLIC juce::juce_recommended_config_flags juce::juce_recommended_lto_flags juce::juce_recommended_warning_flags)
