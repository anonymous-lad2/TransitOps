package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.UserCreateDto;
import com.transitops.dto.UserDto;
import com.transitops.dto.UserListFilterDto;
import com.transitops.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserDto>>> getList(
            UserListFilterDto filter,
            @PageableDefault(size = 20, sort = "dateCreated", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        Page<UserDto> page = userService.getList(filter, pageable);
        return ApiResponses.okPage(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDto>> get(@PathVariable String id) {
        return ApiResponses.ok(userService.get(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserDto>> create(@Valid @RequestBody UserCreateDto dto) {
        return ApiResponses.created(userService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDto>> update(
            @PathVariable String id,
            @Valid @RequestBody UserDto dto
    ) {
        return ApiResponses.ok(userService.update(id, dto));
    }

    @PostMapping("/{id}/organizations")
    public ResponseEntity<ApiResponse<UserDto>> addToOrganization(
            @PathVariable String id,
            @RequestBody Map<String, String> body
    ) {
        String organizationId = body.get("organizationId");
        if (organizationId == null || organizationId.isBlank()) {
            throw new IllegalArgumentException("organizationId is required");
        }
        String role = body.get("role");
        return ApiResponses.ok(userService.addToOrganization(id, organizationId, role));
    }

    @PutMapping("/{id}/organizations/{organizationId}/role")
    public ResponseEntity<ApiResponse<UserDto>> updateOrganizationRole(
            @PathVariable String id,
            @PathVariable String organizationId,
            @RequestBody Map<String, String> body
    ) {
        String role = body.get("role");
        if (role == null || role.isBlank()) {
            throw new IllegalArgumentException("role is required");
        }
        return ApiResponses.ok(userService.updateOrganizationRole(id, organizationId, role));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        userService.delete(id);
        return ApiResponses.noContent();
    }
}
