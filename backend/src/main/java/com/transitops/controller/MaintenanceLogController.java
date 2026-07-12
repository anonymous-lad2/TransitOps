package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.MaintenanceLogDto;
import com.transitops.dto.MaintenanceLogListFilterDto;
import com.transitops.service.MaintenanceLogService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/maintenance-logs")
@RequiredArgsConstructor
public class MaintenanceLogController {

    private final MaintenanceLogService maintenanceLogService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<MaintenanceLogDto>>> getList(
            MaintenanceLogListFilterDto filter,
            @PageableDefault(size = 20, sort = "dateCreated", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        Page<MaintenanceLogDto> page = maintenanceLogService.getList(filter, pageable);
        return ApiResponses.okPage(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MaintenanceLogDto>> get(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        return ApiResponses.ok(maintenanceLogService.get(id, organizationId));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MaintenanceLogDto>> create(
            @Valid @RequestBody MaintenanceLogDto dto
    ) {
        return ApiResponses.created(maintenanceLogService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<MaintenanceLogDto>> update(
            @PathVariable String id,
            @Valid @RequestBody MaintenanceLogDto dto
    ) {
        return ApiResponses.ok(maintenanceLogService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        maintenanceLogService.delete(id, organizationId);
        return ApiResponses.noContent();
    }
}
