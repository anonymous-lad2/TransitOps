package com.transitops.mapper;

import com.transitops.dto.ExpenseDto;
import com.transitops.entity.Expense;
import org.springframework.stereotype.Component;

@Component
public class ExpenseMapper {

    public ExpenseDto toDto(Expense entity) {
        if (entity == null) {
            return null;
        }
        ExpenseDto dto = new ExpenseDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setOrganizationId(entity.getOrganizationId());
        dto.setCreatedByUserId(entity.getCreatedByUserId());
        dto.setVehicleId(entity.getVehicleId());
        dto.setTripId(entity.getTripId());
        dto.setExpenseType(entity.getExpenseType());
        dto.setAmount(entity.getAmount());
        dto.setDescription(entity.getDescription());
        dto.setExpenseDate(entity.getExpenseDate());
        return dto;
    }

    public Expense toEntity(ExpenseDto dto) {
        Expense entity = new Expense();
        apply(dto, entity);
        entity.setOrganizationId(dto.getOrganizationId());
        entity.setCreatedByUserId(dto.getCreatedByUserId());
        return entity;
    }

    public void apply(ExpenseDto dto, Expense entity) {
        entity.setVehicleId(dto.getVehicleId());
        entity.setTripId(dto.getTripId());
        entity.setExpenseType(dto.getExpenseType());
        entity.setAmount(dto.getAmount());
        entity.setDescription(dto.getDescription());
        entity.setExpenseDate(dto.getExpenseDate());
    }
}
