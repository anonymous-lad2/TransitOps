package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.VehicleDto;
import com.transitops.dto.VehicleListFilterDto;
import com.transitops.service.VehicleService;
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
@RequestMapping("/api/vehicles")
@RequiredArgsConstructor
public class VehicleController {

    private final VehicleService vehicleService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<VehicleDto>>> getList(
            VehicleListFilterDto filter,
            @PageableDefault(size = 20, sort = "dateCreated", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        Page<VehicleDto> page = vehicleService.getList(filter, pageable);
        return ApiResponses.okPage(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<VehicleDto>> get(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        return ApiResponses.ok(vehicleService.get(id, organizationId));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<VehicleDto>> create(@Valid @RequestBody VehicleDto dto) {
        return ApiResponses.created(vehicleService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<VehicleDto>> update(
            @PathVariable String id,
            @Valid @RequestBody VehicleDto dto
    ) {
        return ApiResponses.ok(vehicleService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        vehicleService.delete(id, organizationId);
        return ApiResponses.noContent();
    }
}
