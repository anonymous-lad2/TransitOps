package com.transitops.dao;

import com.transitops.entity.BaseEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
public interface BaseDao<T extends BaseEntity, ID> extends JpaRepository<T, ID> {

    List<T> findByOrgId(Long orgId);

    Optional<T> findByIdAndOrgId(ID id, Long orgId);

    List<T> findByUserId(Long userId);

    List<T> findByOrgIdAndUserId(Long orgId, Long userId);

    void deleteByIdAndOrgId(ID id, Long orgId);
}
