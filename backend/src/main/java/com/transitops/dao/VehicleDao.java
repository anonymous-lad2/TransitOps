package com.transitops.dao;

import com.transitops.entity.Vehicle;
import com.transitops.entity.VehicleStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public interface VehicleDao extends BaseDao<Vehicle, Long> {

    Optional<Vehicle> findByOrgIdAndRegistrationNumber(Long orgId, String registrationNumber);

    boolean existsByOrgIdAndRegistrationNumber(Long orgId, String registrationNumber);

    List<Vehicle> findByOrgIdAndStatus(Long orgId, VehicleStatus status);

    List<Vehicle> findByOrgIdAndStatusIn(Long orgId, List<VehicleStatus> statuses);
}
