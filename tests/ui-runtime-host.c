// PC-only native UI harness. No console, socket, payload or device APIs.
#include "er_runtime.h"
#include "er_scene.h"
#include "native_renderer.h"
#include "software_backend.h"
#include <stdio.h>
#include <stdlib.h>
extern void er_register_assets(void) __attribute__((weak));
extern void er_force_full_repaint(void);
static int text_repaint_pending=0;
static JSValue refresh_text(JSContext* ctx, JSValueConst self, int argc, JSValueConst* argv) {
    (void)ctx;(void)self;(void)argc;(void)argv;
    text_repaint_pending=1;
    return JS_UNDEFINED;
}

static JSValue rendered_pixel(JSContext* ctx, JSValueConst self, int argc, JSValueConst* argv) {
    (void)self;
    int32_t x, y;
    if (argc != 2 || JS_ToInt32(ctx, &x, argv[0]) || JS_ToInt32(ctx, &y, argv[1]))
        return JS_EXCEPTION;
    const int width = er_software_fb_width(), height = er_software_fb_height();
    if (x < 0 || y < 0 || x >= width || y >= height) return JS_UNDEFINED;
    return JS_NewUint32(ctx, er_software_framebuffer()[y * width + x] & 0xFFFFFF);
}

int main(int argc, char** argv) {
    if (argc != 2 && argc != 3) return 2;
    FILE* input = fopen(argv[1], "rb");
    if (!input) return 2;
    if (fseek(input, 0, SEEK_END)) { fclose(input); return 2; }
    long length = ftell(input);
    if (length <= 0 || length > 2 * 1024 * 1024) { fclose(input); return 2; }
    rewind(input);
    char* source = malloc((size_t)length + 1);
    if (!source) { fclose(input); return 2; }
    size_t got = fread(source, 1, (size_t)length, input);
    fclose(input);
    if (got != (size_t)length) { free(source); return 2; }
    source[length] = 0;
    // Use the same CPU compositor as the console, without GPU or device APIs.
    if (!er_software_backend_init(1600, 900)) { free(source); return 2; }
    ErRuntimeConfig config = {0};
    config.screen_width = 1600;
    config.screen_height = 900;
    config.screen_scale = 1;
    config.max_stack_size = 1024 * 1024;
    config.memory_limit = 24 * 1024 * 1024;
    // extra_intrinsics deliberately zero, exactly as the PS5 host.
    if (!er_runtime_init(&config)) { free(source); return 2; }
    if (er_register_assets) er_register_assets();
    JSContext* ctx = er_runtime_context();
    JSValue global = JS_GetGlobalObject(ctx);
    JS_SetPropertyStr(ctx, global, "__renderedPixel", JS_NewCFunction(ctx, rendered_pixel, "__renderedPixel", 2));
    JS_SetPropertyStr(ctx, global, "__refreshText", JS_NewCFunction(ctx, refresh_text, "__refreshText", 0));
    int status = !er_runtime_load_source(source, (size_t)length, "trofy-ui-test.js");
    if (!status) { er_runtime_pump(); if(text_repaint_pending)er_force_full_repaint(); er_commit(); }
    if (*er_runtime_last_error()) { fprintf(stderr, "%s\n", er_runtime_last_error()); status = 1; }
    JSValue failures = JS_GetPropertyStr(ctx, global, "__runtime_failed");
    int32_t count = 0;
    JS_ToInt32(ctx, &count, failures);
    if (count) status = 1;
    JS_FreeValue(ctx, failures);
    JS_FreeValue(ctx, global);
    if (argc == 3) {
        FILE* frame = fopen(argv[2], "wb");
        if (!frame) status = 1;
        else {
            fprintf(frame, "P6\n1600 900\n255\n");
            const uint32_t* pixels = er_software_framebuffer();
            for (int i=0;i<1600*900;i++) {
                unsigned char rgb[3]={(pixels[i]>>16)&255,(pixels[i]>>8)&255,pixels[i]&255};
                fwrite(rgb,1,3,frame);
            }
            fclose(frame);
        }
    }
    er_runtime_shutdown();
    er_software_backend_destroy();
    free(source);
    return status;
}
