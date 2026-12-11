"""Lets acestep.cpp merge a LoRA into the lyric encoder too: keys under encoder.* go to the condition encoder, the rest
to the DiT decoder, as before. Run once on the source tree; it refuses to patch twice."""
from pathlib import Path

SRC = Path("D:/vf-build/cpp/acestep.cpp/src")


def sub(path, old, new, count=1):
    f = SRC / path
    t = f.read_text(encoding="utf-8")
    if t.count(old) != count:
        raise SystemExit(f"{path}: expected {count} of {old[:60]!r}, found {t.count(old)}")
    f.write_text(t.replace(old, new), encoding="utf-8", newline="")


am = "adapter-merge.h"
sub(am, """    if (s.compare(0, 8, "decoder.") != 0) {
        s = "decoder." + s;
    }

    return s + ".weight";""", """    if (s.compare(0, 8, "decoder.") != 0 && s.compare(0, 8, "encoder.") != 0) {
        s = "decoder." + s;   // encoder.* keys: the condition encoder (the lyric encoder), merged by cond_ggml_load
    }

    return s + ".weight";""")
sub(am, """                               float               scale,
                               ggml_backend_t      backend) {
    int alpha_cfg = adapter_read_alpha(cfg_dir.c_str());""", """                               float               scale,
                               ggml_backend_t      backend,
                               const char *        only) {
    int alpha_cfg = adapter_read_alpha(cfg_dir.c_str());
    size_t only_len = strlen(only);""")
sub(am, """        std::string base = lora_base_name(e.name);
        if (base.empty()) {
            continue;
        }
        if (lora_is_a(e.name)) {""", """        std::string base = lora_base_name(e.name);
        if (base.empty() || base.compare(0, only_len, only) != 0) {
            continue;   // a tensor of the other module (decoder vs condition encoder)
        }
        if (lora_is_a(e.name)) {""")
sub(am, """                          float             scale,
                          ggml_backend_t    backend) {
    std::string sf_path;""", """                          float             scale,
                          ggml_backend_t    backend,
                          const char *      only = "decoder.") {
    std::string sf_path;""")
sub(am, """    if (adapter_detect_lokr(st)) {
        ok = adapter_merge_lokr(wctx, gf, st, scale, backend);
    } else {
        ok = adapter_merge_lora(wctx, gf, st, cfg_dir, scale, backend);
    }""", """    if (adapter_detect_lokr(st)) {
        ok = strcmp(only, "decoder.") == 0 ? adapter_merge_lokr(wctx, gf, st, scale, backend) : true;
    } else {
        ok = adapter_merge_lora(wctx, gf, st, cfg_dir, scale, backend, only);
    }""")

ce = "cond-enc.h"
sub(ce, "#include", '#include "adapter-merge.h"\n#include', 1) if "adapter-merge.h" not in (SRC / ce).read_text(
    encoding="utf-8") else None
sub(ce, "static bool cond_ggml_load(CondGGML * m, const char * gguf_path) {",
    "static bool cond_ggml_load(CondGGML * m, const char * gguf_path, const char * adapter_path = nullptr,\n"
    "                           float adapter_scale = 1.0f) {")
sub(ce, """    m->null_cond_emb = gf_load_tensor(&m->wctx, gf, "null_condition_emb");

    if (!wctx_alloc(&m->wctx, m->backend)) {""", """    m->null_cond_emb = gf_load_tensor(&m->wctx, gf, "null_condition_emb");

    // An adapter trained on the lyric encoder too: merge its encoder.* tensors before upload (a decoder-only adapter
    // has none, and this merges nothing).
    if (adapter_path) {
        if (adapter_merge(&m->wctx, gf, adapter_path, adapter_scale, m->backend, "encoder.")) {
            fprintf(stderr, "[Adapter] CondEncoder: merged the adapter's encoder tensors\\n");
        }
    }

    if (!wctx_alloc(&m->wctx, m->backend)) {""")

ms = "model-store.cpp"
sub(ms, """        } else if (k.kind == MODEL_DIT) {
            h ^= std::hash<std::string>{}(k.adapter_path)""", """        } else if (k.kind == MODEL_DIT || k.kind == MODEL_COND_ENC) {
            h ^= std::hash<std::string>{}(k.adapter_path)""")
sub(ms, """        if (a.kind == MODEL_DIT) {
            return a.adapter_path == b.adapter_path && a.adapter_scale == b.adapter_scale;""", """        if (a.kind == MODEL_DIT || a.kind == MODEL_COND_ENC) {
            return a.adapter_path == b.adapter_path && a.adapter_scale == b.adapter_scale;""")
sub(ms, "    if (!cond_ggml_load(m, k.path.c_str())) {",
    "    if (!cond_ggml_load(m, k.path.c_str(), k.adapter_path.empty() ? nullptr : k.adapter_path.c_str(),\n"
    "                        k.adapter_scale)) {")

ps = "pipeline-synth.cpp"
sub(ps, """    ctx->cond_enc_key.kind = MODEL_COND_ENC;
    ctx->cond_enc_key.path = params->dit_path;""", """    ctx->cond_enc_key.kind          = MODEL_COND_ENC;
    ctx->cond_enc_key.path          = params->dit_path;
    ctx->cond_enc_key.adapter_path  = params->adapter_path ? params->adapter_path : "";   // its encoder.* tensors
    ctx->cond_enc_key.adapter_scale = params->adapter_scale;""")
print("patched")
