package com.transitops.dao;

import com.transitops.entity.Organization;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface OrganizationDao extends JpaRepository<Organization, String> {

    @Query("select o from Organization o where o.enabled = true")
    List<Organization> findAllActive();

    @Query("select o from Organization o where o.id = :id and o.enabled = true")
    Optional<Organization> findActiveById(@Param("id") String id);
}
