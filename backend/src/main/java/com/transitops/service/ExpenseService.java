package com.transitops.service;

import com.transitops.dao.ExpenseDao;
import com.transitops.dao.customQuery.ExpenseJpaQueries;
import com.transitops.dto.ExpenseDto;
import com.transitops.dto.ExpenseListFilterDto;
import com.transitops.entity.Expense;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.ExpenseMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional
public class ExpenseService {

    private final ExpenseDao expenseDao;
    private final ExpenseJpaQueries expenseJpaQueries;
    private final ExpenseMapper expenseMapper;
    private final VehicleService vehicleService;

    @Transactional(readOnly = true)
    public ExpenseDto get(String id, String organizationId) {
        return expenseMapper.toDto(findEntity(id, organizationId));
    }

    @Transactional(readOnly = true)
    public Page<ExpenseDto> getList(ExpenseListFilterDto filter, Pageable pageable) {
        if (!StringUtils.hasText(filter.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        return expenseJpaQueries.getList(filter, pageable).map(expenseMapper::toDto);
    }

    public ExpenseDto create(ExpenseDto dto) {
        validateDto(dto);
        validateVehicleIfPresent(dto);

        Expense saved = expenseDao.save(expenseMapper.toEntity(dto));
        return expenseMapper.toDto(saved);
    }

    public ExpenseDto update(String id, ExpenseDto dto) {
        validateDto(dto);
        validateVehicleIfPresent(dto);
        Expense entity = findEntity(id, dto.getOrganizationId());

        expenseMapper.apply(dto, entity);
        return expenseMapper.toDto(expenseDao.save(entity));
    }

    public void delete(String id, String organizationId) {
        if (expenseDao.findByIdAndOrganizationId(id, organizationId).isEmpty()) {
            throw new ResourceNotFoundException("Expense not found: " + id);
        }
        expenseDao.deleteByIdAndOrganizationId(id, organizationId);
    }

    public Expense findEntity(String id, String organizationId) {
        return expenseDao.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found: " + id));
    }

    private void validateDto(ExpenseDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        if (dto.getExpenseType() == null) {
            throw new IllegalArgumentException("expenseType is required");
        }
        if (dto.getAmount() == null || dto.getAmount().signum() <= 0) {
            throw new IllegalArgumentException("amount must be greater than zero");
        }
        if (dto.getExpenseDate() == null) {
            throw new IllegalArgumentException("expenseDate is required");
        }
    }

    private void validateVehicleIfPresent(ExpenseDto dto) {
        if (StringUtils.hasText(dto.getVehicleId())) {
            vehicleService.findEntity(dto.getVehicleId(), dto.getOrganizationId());
        }
    }
}
