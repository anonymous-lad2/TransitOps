package com.transitops.exception;

import com.transitops.api.ApiError;
import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNotFound(ResourceNotFoundException ex) {
        return ApiResponses.error(
                HttpStatus.NOT_FOUND,
                new ApiError("NOT_FOUND", ex.getMessage())
        );
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ApiResponse<Void>> handleConflict(ConflictException ex) {
        return ApiResponses.error(
                HttpStatus.CONFLICT,
                new ApiError("CONFLICT", ex.getMessage())
        );
    }

    @ExceptionHandler(DuplicateRegistrationException.class)
    public ResponseEntity<ApiResponse<Void>> handleDuplicateRegistration(DuplicateRegistrationException ex) {
        return ApiResponses.error(
                HttpStatus.CONFLICT,
                new ApiError("DUPLICATE_REGISTRATION", ex.getMessage())
        );
    }

    @ExceptionHandler(DuplicateLicenseException.class)
    public ResponseEntity<ApiResponse<Void>> handleDuplicateLicense(DuplicateLicenseException ex) {
        return ApiResponses.error(
                HttpStatus.CONFLICT,
                new ApiError("DUPLICATE_LICENSE", ex.getMessage())
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleBadRequest(IllegalArgumentException ex) {
        return ApiResponses.error(
                HttpStatus.BAD_REQUEST,
                new ApiError("BAD_REQUEST", ex.getMessage())
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException ex) {
        List<ApiError> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(this::toApiError)
                .toList();
        return ApiResponses.error(HttpStatus.BAD_REQUEST, errors);
    }

    private ApiError toApiError(FieldError fieldError) {
        return new ApiError("VALIDATION_ERROR", fieldError.getDefaultMessage(), fieldError.getField());
    }
}
