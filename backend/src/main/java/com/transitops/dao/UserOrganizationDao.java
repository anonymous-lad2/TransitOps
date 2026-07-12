package com.transitops.dao;

import com.transitops.entity.UserOrganization;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserOrganizationDao extends JpaRepository<UserOrganization, String> {

    List<UserOrganization> findByUser_Id(String userId);

    List<UserOrganization> findByOrganization_Id(String organizationId);

    Page<UserOrganization> findByOrganization_Id(String organizationId, Pageable pageable);

    Optional<UserOrganization> findByUser_IdAndOrganization_Id(String userId, String organizationId);
}
