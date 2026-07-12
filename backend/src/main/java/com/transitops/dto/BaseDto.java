package com.transitops.dto;

import java.util.Date;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public abstract class BaseDto {

    private Long id;
    private Long orgId;
    private Long userId;
    private Date dateCreated;
    private Date lastUpdated;
}
