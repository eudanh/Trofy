// Strict HTTPS-only GitHub release fetcher/downloader. No direct filesystem writes.
#pragma once
#include <stddef.h>
#ifdef __cplusplus
extern "C" {
#endif

typedef int (*trofy_http_write_fn)(void* opaque,const void* data,size_t size);
typedef void (*trofy_http_progress_fn)(long long loaded,long long total,void* opaque);
typedef int (*trofy_http_cancel_fn)(void* opaque);

typedef struct {
    int ok;
    long http_status;
    long long bytes;
    char error[64];
} trofy_http_result_t;

int trofy_is_allowed_update_url(const char* url,int allow_loopback_http);
int trofy_update_http_get(const char* url,const char* user_agent,char** out_body,size_t* out_len,
                          size_t max_bytes,trofy_http_result_t* result);
int trofy_update_http_download(const char* url,const char* user_agent,trofy_http_write_fn writer,void* writer_ctx,
                               trofy_http_progress_fn progress,void* progress_ctx,
                               trofy_http_cancel_fn cancel,void* cancel_ctx,trofy_http_result_t* result);
int trofy_shadowmount_post(const char* path,const char* json_body,unsigned int timeout_ms,long* out_status);
int trofy_shadowmount_request(const char* path,const char* json_body,unsigned int timeout_ms,long* out_status,
                              char** out_body,size_t* out_len);
void trofy_stop_local_web(void);

#ifdef __cplusplus
}
#endif
