package com.transitops.dto;

import com.transitops.entity.MaintenanceStatus;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MaintenanceLogListFilterDto extends BaseFilterDto {

    private String id;
    private String organizationId;
    private String vehicleId;
    private String maintenanceType;
    private MaintenanceStatus status;
}
