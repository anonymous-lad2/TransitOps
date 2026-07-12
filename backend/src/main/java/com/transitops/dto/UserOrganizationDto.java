package com.transitops.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserOrganizationDto extends BaseDto {

    private String userId;
    private String organizationId;
    private boolean enabled = true;

    private String role;

    private String userEmail;
    private String userFullName;
    private String organizationName;
}
