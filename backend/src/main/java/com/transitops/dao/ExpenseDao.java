package com.transitops.dao;

import com.transitops.entity.Expense;
import org.springframework.stereotype.Repository;

@Repository
public interface ExpenseDao extends BaseDao<Expense, String> {
}
