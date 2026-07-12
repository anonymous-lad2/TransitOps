package com.transitops.dao;

import com.transitops.entity.FuelLog;
import org.springframework.stereotype.Repository;

@Repository
public interface FuelLogDao extends BaseDao<FuelLog, String> {
}
