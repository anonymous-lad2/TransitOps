package com.transitops.api;

import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ApiError {

    private String errorLogId;
    private String code;
    private String description;
    private String field;

    public ApiError(String code, String description) {
        this(code, description, null);
    }

    public ApiError(String code, String description, String field) {
        this.errorLogId = UUID.randomUUID().toString();
        this.code = code;
        this.description = description;
        this.field = field;
    }
}
