package com.transitops.dto;

import com.transitops.entity.status.ExpenseType;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

@Getter
@Setter
public class ExpenseListFilterDto extends BaseFilterDto {

    private String id;
    private String organizationId;
    private String vehicleId;
    private String tripId;
    private ExpenseType expenseType;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate expenseDateFrom;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate expenseDateTo;
}
