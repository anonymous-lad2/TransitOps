package com.transitops.dto;

import lombok.Getter;
import lombok.Setter;

/**
 * DTO base for org-scoped resources.
 */
@Getter
@Setter
public abstract class OrgScopedDto extends BaseDto {

    private String organizationId;
    private String createdByUserId;
}
