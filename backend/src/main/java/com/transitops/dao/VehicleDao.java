package com.transitops.dao;

import com.transitops.entity.Vehicle;
<<<<<<< HEAD
import com.transitops.entity.VehicleStatus;
=======
import com.transitops.entity.status.VehicleStatus;
>>>>>>> origin/dev-uat
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public interface VehicleDao extends BaseDao<Vehicle, String> {

    Optional<Vehicle> findByOrganizationIdAndRegistrationNumber(String organizationId, String registrationNumber);

    boolean existsByOrganizationIdAndRegistrationNumber(String organizationId, String registrationNumber);

    List<Vehicle> findByOrganizationIdAndStatus(String organizationId, VehicleStatus status);

    List<Vehicle> findByOrganizationIdAndStatusIn(String organizationId, List<VehicleStatus> statuses);
}
