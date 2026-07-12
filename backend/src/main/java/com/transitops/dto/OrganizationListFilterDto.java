package com.transitops.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OrganizationListFilterDto extends BaseFilterDto {

    private String id;
    private String name;
    private Boolean enabled;
    private String timezone;
    private String country;
    private String mobileNumber;
}
