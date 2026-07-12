package com.transitops.api;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.domain.Page;

@Getter
@Setter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private T data;
    private List<ApiError> errors;
    private ApiPaging paging;
    private Set<String> expandable;
    private Map<String, Object> extra;

    public ApiResponse() {
        this.expandable = Collections.emptySet();
    }

    public ApiResponse(T data) {
        this(data, null, null, null, null);
    }

    public ApiResponse(T data, Page<?> page) {
        this(data, null, page, null, null);
    }

    public ApiResponse(T data, List<ApiError> errors, Page<?> page, Set<String> expandable) {
        this(data, errors, page, expandable, null);
    }

    public ApiResponse(
            T data,
            List<ApiError> errors,
            Page<?> page,
            Set<String> expandable,
            Map<String, Object> extra
    ) {
        this.data = data;
        this.errors = errors;
        this.paging = page == null ? null : new ApiPaging(page);
        this.expandable = expandable == null ? Collections.emptySet() : expandable;
        this.extra = extra;
    }

    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(data);
    }

    public static <T> ApiResponse<T> success(T data, Page<?> page) {
        return new ApiResponse<>(data, page);
    }

    public static <T> ApiResponse<T> error(List<ApiError> errors) {
        return new ApiResponse<>(null, errors, null, null, null);
    }

    public static <T> ApiResponse<T> error(ApiError error) {
        return error(List.of(error));
    }
}
