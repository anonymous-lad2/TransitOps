package com.transitops.dto;

import com.transitops.entity.status.ExpenseType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ExpenseDto extends OrgScopedDto {

    private String vehicleId;

    private String tripId;

    @NotNull
    private ExpenseType expenseType;

    @NotNull
    @DecimalMin("0.01")
    private BigDecimal amount;

    private String description;

    @NotNull
    private LocalDate expenseDate;
}
