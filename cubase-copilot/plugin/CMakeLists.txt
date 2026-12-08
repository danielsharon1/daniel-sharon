# Cubase Copilot as a VST3 plugin: the chat window opens inside Cubase as a plugin editor.
# Audio passes through untouched. The plugin talks to Cubase over the same loopMIDI
# Mackie Control ports the standalone app uses (opened from inside the plugin with JUCE).
cmake_minimum_required(VERSION 3.22)
project(CubaseCopilot VERSION 0.8.0)

set(CMAKE_CXX_STANDARD 20)

include(FetchContent)
FetchContent_Declare(JUCE
    GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
    GIT_TAG 8.0.4
    GIT_SHALLOW TRUE)
FetchContent_MakeAvailable(JUCE)

juce_add_plugin(CopilotPlugin
    COMPANY_NAME "Cubase Copilot"
    PRODUCT_NAME "Copilot"
    BUNDLE_ID "com.cubasecopilot.copilot"
    PLUGIN_MANUFACTURER_CODE Cplt
    PLUGIN_CODE Cpl1
    FORMATS VST3
    IS_SYNTH FALSE
    NEEDS_MIDI_INPUT FALSE
    NEEDS_MIDI_OUTPUT FALSE
    IS_MIDI_EFFECT FALSE
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    VST3_CATEGORIES Fx Tools
    NEEDS_WEBVIEW2 TRUE
    COPY_PLUGIN_AFTER_BUILD FALSE)

# The chat UI is the same page as the standalone app.
juce_add_binary_data(CopilotAssets SOURCES ${CMAKE_CURRENT_SOURCE_DIR}/../m1/app/Copilot.html)

target_sources(CopilotPlugin PRIVATE
    Source/PluginProcessor.cpp
    Source/PluginEditor.cpp
    Source/MidiBridge.cpp
    Source/HostWindows.cpp
    Source/PluginCache.cpp
    Source/SampleLibrary.cpp
    Source/HardwareInfo.cpp
    Source/ForgeCall.cpp)

target_compile_definitions(CopilotPlugin PUBLIC
    JUCE_WEB_BROWSER=1
    JUCE_USE_CURL=0
    JUCE_VST3_CAN_REPLACE_VST2=0
    JUCE_USE_WIN_WEBVIEW2_WITH_STATIC_LINKING=1
    JUCE_DISPLAY_SPLASH_SCREEN=0)

target_link_libraries(CopilotPlugin
    PRIVATE
        CopilotAssets
        juce::juce_audio_utils
        juce::juce_gui_extra
    PUBLIC
        juce::juce_recommended_config_flags
        juce::juce_recommended_lto_flags
        juce::juce_recommended_warning_flags)
