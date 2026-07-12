package com.transitops.dto;

import com.transitops.entity.TripStatus;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TripListFilterDto extends BaseFilterDto {

    private String id;
    private String organizationId;
    private String source;
    private String destination;
    private String vehicleId;
    private String driverId;
    private TripStatus status;
}
