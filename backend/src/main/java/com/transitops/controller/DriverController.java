package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.DriverDto;
import com.transitops.dto.DriverListFilterDto;
import com.transitops.service.DriverService;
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
@RequestMapping("/api/drivers")
@RequiredArgsConstructor
public class DriverController {

    private final DriverService driverService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<DriverDto>>> getList(
            DriverListFilterDto filter,
            @PageableDefault(size = 20, sort = "dateCreated", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        Page<DriverDto> page = driverService.getList(filter, pageable);
        return ApiResponses.okPage(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DriverDto>> get(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        return ApiResponses.ok(driverService.get(id, organizationId));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DriverDto>> create(@Valid @RequestBody DriverDto dto) {
        return ApiResponses.created(driverService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<DriverDto>> update(
            @PathVariable String id,
            @Valid @RequestBody DriverDto dto
    ) {
        return ApiResponses.ok(driverService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        driverService.delete(id, organizationId);
        return ApiResponses.noContent();
    }
}
