package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.OrganizationDto;
import com.transitops.dto.OrganizationListFilterDto;
import com.transitops.dto.OrganizationSettingsDto;
import com.transitops.service.OrganizationService;
import jakarta.validation.Valid;
import java.util.List;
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
@RequestMapping("/api/organizations")
@RequiredArgsConstructor
public class OrganizationController {

    private final OrganizationService organizationService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrganizationDto>>> getList(
            OrganizationListFilterDto filter,
            @PageableDefault(size = 20, sort = "dateCreated", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        Page<OrganizationDto> page = organizationService.getList(filter, pageable);
        return ApiResponses.okPage(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrganizationDto>> get(@PathVariable String id) {
        return ApiResponses.ok(organizationService.get(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<OrganizationDto>> create(@Valid @RequestBody OrganizationDto dto) {
        return ApiResponses.created(organizationService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<OrganizationDto>> update(
            @PathVariable String id,
            @Valid @RequestBody OrganizationDto dto
    ) {
        return ApiResponses.ok(organizationService.update(id, dto));
    }

    @GetMapping("/{id}/settings")
    public ResponseEntity<ApiResponse<OrganizationSettingsDto>> getSettings(@PathVariable String id) {
        return ApiResponses.ok(organizationService.getSettings(id));
    }

    @PutMapping("/{id}/settings")
    public ResponseEntity<ApiResponse<OrganizationSettingsDto>> updateSettings(
            @PathVariable String id,
            @Valid @RequestBody OrganizationSettingsDto dto
    ) {
        return ApiResponses.ok(organizationService.updateSettings(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        organizationService.delete(id);
        return ApiResponses.noContent();
    }
}
