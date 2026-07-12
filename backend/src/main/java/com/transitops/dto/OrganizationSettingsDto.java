package com.transitops.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OrganizationSettingsDto {

    @NotBlank
    @Size(max = 150)
    private String name;

    @Size(max = 8)
    private String currency = "INR";

    @Size(max = 8)
    private String distanceUnit = "km";
}
