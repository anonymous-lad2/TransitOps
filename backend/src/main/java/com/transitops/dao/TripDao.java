package com.transitops.dao;

import com.transitops.entity.Trip;
import com.transitops.entity.TripStatus;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public interface TripDao extends BaseDao<Trip, String> {

    List<Trip> findByOrganizationIdAndStatus(String organizationId, TripStatus status);

    List<Trip> findByOrganizationIdAndVehicle_Id(String organizationId, String vehicleId);

    List<Trip> findByOrganizationIdAndDriver_Id(String organizationId, String driverId);
}
