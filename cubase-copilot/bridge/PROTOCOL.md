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

## Open questions for M1
1. Exact call path and signature of `trySetSlotPlugin` on 15.0.x.
2. Whether DirectAccess exposes track input/output routing and tempo.
3. Maximum SysEx size MIDI Remote accepts per message (affects chunk size).
