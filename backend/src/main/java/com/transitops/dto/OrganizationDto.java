package com.transitops.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OrganizationDto extends BaseDto {

    @NotBlank
    @Size(max = 150)
    private String name;

    private boolean enabled = true;

    @Size(max = 64)
    private String timezone;

    @Size(max = 8)
    private String country;

    @Size(max = 20)
    private String mobileNumber;

    @Size(max = 8)
    private String currency = "INR";

    @Size(max = 8)
    private String distanceUnit = "km";
}
