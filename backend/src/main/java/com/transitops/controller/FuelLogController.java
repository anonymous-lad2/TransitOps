package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.FuelLogDto;
import com.transitops.dto.FuelLogListFilterDto;
import com.transitops.service.FuelLogService;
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
@RequestMapping("/api/fuel-logs")
@RequiredArgsConstructor
public class FuelLogController {

    private final FuelLogService fuelLogService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<FuelLogDto>>> getList(
            FuelLogListFilterDto filter,
            @PageableDefault(size = 20, sort = "fuelDate", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        Page<FuelLogDto> page = fuelLogService.getList(filter, pageable);
        return ApiResponses.okPage(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<FuelLogDto>> get(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        return ApiResponses.ok(fuelLogService.get(id, organizationId));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FuelLogDto>> create(@Valid @RequestBody FuelLogDto dto) {
        return ApiResponses.created(fuelLogService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<FuelLogDto>> update(
            @PathVariable String id,
            @Valid @RequestBody FuelLogDto dto
    ) {
        return ApiResponses.ok(fuelLogService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        fuelLogService.delete(id, organizationId);
        return ApiResponses.noContent();
    }
}
