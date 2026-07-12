package com.transitops.dao;

import com.transitops.entity.OrgScopedEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

/**
 * Tenant-aware repository helpers for {@link OrgScopedEntity} subclasses.
 */
@NoRepositoryBean
public interface BaseDao<T extends OrgScopedEntity, ID> extends JpaRepository<T, ID> {

    List<T> findByOrganizationId(String organizationId);

    Optional<T> findByIdAndOrganizationId(ID id, String organizationId);

    List<T> findByOrganizationIdAndCreatedByUserId(String organizationId, String createdByUserId);

    void deleteByIdAndOrganizationId(ID id, String organizationId);
}
