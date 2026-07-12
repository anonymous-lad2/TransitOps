package com.transitops.dao;

import com.transitops.entity.MaintenanceLog;
import com.transitops.entity.MaintenanceStatus;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public interface MaintenanceLogDao extends BaseDao<MaintenanceLog, String> {

    List<MaintenanceLog> findByOrganizationIdAndVehicle_Id(String organizationId, String vehicleId);

    List<MaintenanceLog> findByOrganizationIdAndStatus(String organizationId, MaintenanceStatus status);

    List<MaintenanceLog> findByOrganizationIdAndVehicle_IdAndStatus(
            String organizationId,
            String vehicleId,
            MaintenanceStatus status
    );
}
