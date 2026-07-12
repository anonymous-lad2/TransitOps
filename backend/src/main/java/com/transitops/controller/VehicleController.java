package com.transitops.controller;

import com.transitops.dto.VehicleCreateRequest;
import com.transitops.dto.VehicleDto;
import com.transitops.dto.VehicleUpdateRequest;
import com.transitops.service.VehicleService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vehicles")
@RequiredArgsConstructor
public class VehicleController {

    private final VehicleService vehicleService;

    @PostMapping
    public ResponseEntity<VehicleDto> create(
            @Valid @RequestBody VehicleCreateRequest request,
            @RequestHeader("X-Org-Id") Long orgId,
            @RequestHeader("X-User-Id") Long userId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(vehicleService.create(request, orgId, userId));
    }

    @GetMapping
    public List<VehicleDto> list(@RequestHeader("X-Org-Id") Long orgId) {
        return vehicleService.findAll(orgId);
    }

    @GetMapping("/{id}")
    public VehicleDto get(@PathVariable Long id, @RequestHeader("X-Org-Id") Long orgId) {
        return vehicleService.findById(id, orgId);
    }

    @PutMapping("/{id}")
    public VehicleDto update(
            @PathVariable Long id,
            @Valid @RequestBody VehicleUpdateRequest request,
            @RequestHeader("X-Org-Id") Long orgId) {
        return vehicleService.update(id, request, orgId);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, @RequestHeader("X-Org-Id") Long orgId) {
        vehicleService.delete(id, orgId);
        return ResponseEntity.noContent().build();
    }
}
