package com.transitops.api;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/**
 * Helpers to build {@link ResponseEntity}{@ {@link ApiResponse} (Performoo-style).
 */
public final class ApiResponses {

    private ApiResponses() {
    }

    public static <T> ResponseEntity<ApiResponse<T>> ok(T data) {
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    public static <T> ResponseEntity<ApiResponse<T>> ok(T data, Page<?> page) {
        return ResponseEntity.ok(ApiResponse.success(data, page));
    }

    /** Performoo-style list: data = page content, paging = page metadata. */
    public static <T> ResponseEntity<ApiResponse<List<T>>> okPage(Page<T> page) {
        return ResponseEntity.ok(new ApiResponse<>(page.getContent(), null, page, null));
    }

    public static <T> ResponseEntity<ApiResponse<T>> created(T data) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(data));
    }

    public static <T> ResponseEntity<ApiResponse<T>> noContent() {
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    public static <T> ResponseEntity<ApiResponse<T>> error(HttpStatus status, ApiError error) {
        return ResponseEntity.status(status).body(ApiResponse.error(error));
    }

    public static <T> ResponseEntity<ApiResponse<T>> error(HttpStatus status, List<ApiError> errors) {
        return ResponseEntity.status(status).body(ApiResponse.error(errors));
    }
}
