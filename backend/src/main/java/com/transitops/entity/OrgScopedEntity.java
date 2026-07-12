package com.transitops.entity;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;

/**
 * Base for multi-tenant domain rows (vehicles, drivers, trips, etc.).
 * Always scoped by organization UUID.
 */
@Getter
@Setter
@MappedSuperclass
public abstract class OrgScopedEntity extends BaseEntity {

    @Column(name = "organization_id", nullable = false, length = 36)
    private String organizationId;

    /** User who created the record (global user UUID). */
    @Column(name = "created_by_user_id", length = 36)
    private String createdByUserId;
}
