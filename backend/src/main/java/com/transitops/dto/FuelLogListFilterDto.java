package com.transitops.dto;

import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

@Getter
@Setter
public class FuelLogListFilterDto extends BaseFilterDto {

    private String id;
    private String organizationId;
    private String vehicleId;
    private String tripId;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate fuelDateFrom;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate fuelDateTo;
}
