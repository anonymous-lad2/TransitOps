package com.transitops.controller;

import com.transitops.api.ApiResponse;
import com.transitops.api.ApiResponses;
import com.transitops.dto.TripDto;
import com.transitops.dto.TripListFilterDto;
import com.transitops.service.TripService;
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
@RequestMapping("/api/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TripDto>>> getList(
            TripListFilterDto filter,
            @PageableDefault(size = 20, sort = "dateCreated", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        Page<TripDto> page = tripService.getList(filter, pageable);
        return ApiResponses.okPage(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TripDto>> get(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        return ApiResponses.ok(tripService.get(id, organizationId));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TripDto>> create(@Valid @RequestBody TripDto dto) {
        return ApiResponses.created(tripService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TripDto>> update(
            @PathVariable String id,
            @Valid @RequestBody TripDto dto
    ) {
        return ApiResponses.ok(tripService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String id,
            @RequestParam String organizationId
    ) {
        tripService.delete(id, organizationId);
        return ApiResponses.noContent();
    }
}
