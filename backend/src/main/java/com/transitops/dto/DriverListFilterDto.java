package com.transitops.dto;

import com.transitops.entity.DriverStatus;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverListFilterDto extends BaseFilterDto {

    private String id;
    private String organizationId;
    private String name;
    private String licenseNumber;
    private String licenseCategory;
    private String contactNumber;
    private DriverStatus status;
}
