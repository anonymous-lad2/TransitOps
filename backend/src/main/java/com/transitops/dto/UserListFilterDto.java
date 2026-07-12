package com.transitops.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserListFilterDto extends BaseFilterDto {

    private String id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private Boolean enabled;
    private String organizationId;
}
