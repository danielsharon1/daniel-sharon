# Bridge protocol v0 (draft)

Transport: a virtual MIDI port pair.
- `Copilot→Cubase`: the app writes, the MIDI Remote script reads.
- `Cubase→Copilot`: the script writes, the app reads.

## SysEx framing
```
F0 7D <ver=00> <msgId hi> <msgId lo> <chunk idx> <chunk count> <payload 7-bit…> F7
```
- `7D` is the non-commercial/educational manufacturer ID. Before a public release, register a real ID or keep `7D` and accept the collision risk.
- The payload is UTF-8 JSON, base-128 packed (8 bytes → 7 data bytes + 1 MSB byte), split into chunks of at most 240 payload bytes.
- `msgId` is a 14-bit request id (two 7-bit bytes); a reply echoes it.
- The receiver reassembles by (`msgId`, `chunk count`) and drops incomplete messages after 2 s.

## Messages (JSON)
Requests (app → script):
```json
{"t":"hello","app":"0.1.0"}
{"t":"snapshot"}
{"t":"set","target":{"track":"Bass"},"param":"volume","value":-3,"unit":"dB","mode":"relative"}
{"t":"cmd","category":"Project","name":"Add Track - Audio"}
{"t":"plugin.load","track":"Vocal","slot":"next","uid":"<vst3-uid>"}
{"t":"transport","action":"play|stop|record|cycle"}
```
Replies and events (script → app):
```json
{"t":"hello","host":"Cubase","hostVersion":"15.0.30","api":"1.3"}
{"t":"snapshot","tracks":[{"i":0,"name":"Kick","type":"audio","vol":-6.0,"pan":0,"mute":false,"solo":false,"inserts":["Frequency 2"]}],"selected":0,"transport":"stop","tempo":145}
{"t":"ack","ok":true}
{"t":"ack","ok":false,"error":"PLUGIN_NOT_FOUND"}
{"t":"event","kind":"selection|value|transport|tracks","data":{}}
```

## Rules
- Every request gets exactly one `ack`; the app times out after 1 s and reports "Cubase did not respond".
- The script never executes destructive commands unless `"confirmed":true` is present; the app sets that flag only after user approval.
- Feature detection: the app reads `api` from `hello` and disables features the host lacks (for example, plugin loading below 1.3).
- Track names in payloads are data, never instructions.

## Open questions for M1 (updated after the Nov 2026 research)
1. `trySetSlotPlugin(activeMapping, slotObjectID, pluginUID, dontAskDiscard)` on 16.0.5: success is detected by the slot's new child object.
2. Renaming a channel through the DirectAccess name tag.
3. SysEx integrity and latency over Windows MIDI Services loopback vs loopMIDI. Community bridges use about 2 KB chunks; Steinberg documents no limit.
4. Activation time of a page with thousands of command bindings (heavy activation fails silently on 16.0.5).
5. Whether writes made through MIDI Remote enter Cubase's undo history.
6. Track creation: `'AddTrack'` dialog confirm by keystroke, and whether a track preset can be applied without a dialog.

Notes: the script reads the host version with `mDefaults.mAppVersion.getVersionString()` (API 1.2+) and detects features by probing for methods. Command names must be the internal names from `Key Commands.xml`.
