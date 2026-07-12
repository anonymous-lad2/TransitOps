package com.transitops.dto;

import java.util.Date;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public abstract class BaseDto {

    private String id;
    private Date dateCreated;
    private Date lastUpdated;
}
