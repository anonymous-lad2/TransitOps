package com.transitops.dto;

<<<<<<< HEAD
import com.transitops.entity.VehicleStatus;
=======
import com.transitops.entity.status.VehicleStatus;
>>>>>>> origin/dev-uat
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VehicleListFilterDto extends BaseFilterDto {

    private String id;
    private String organizationId;
    private String registrationNumber;
    private String name;
    private String type;
    private VehicleStatus status;
    private String region;
}
