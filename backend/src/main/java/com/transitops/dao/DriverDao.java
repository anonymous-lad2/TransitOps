package com.transitops.dao;

import com.transitops.entity.Driver;
import com.transitops.entity.DriverStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public interface DriverDao extends BaseDao<Driver, String> {

    Optional<Driver> findByOrganizationIdAndLicenseNumber(String organizationId, String licenseNumber);

    boolean existsByOrganizationIdAndLicenseNumber(String organizationId, String licenseNumber);

    List<Driver> findByOrganizationIdAndStatus(String organizationId, DriverStatus status);
}
