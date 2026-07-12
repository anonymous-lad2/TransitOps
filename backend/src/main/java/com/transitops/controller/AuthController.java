package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.AuthLoginRequest;
import com.transitops.dto.AuthRegisterRequest;
import com.transitops.dto.AuthResponse;
import com.transitops.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody AuthRegisterRequest request) {
        return ApiResponses.created(userService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody AuthLoginRequest request) {
        return ApiResponses.ok(userService.login(request));
    }
}
