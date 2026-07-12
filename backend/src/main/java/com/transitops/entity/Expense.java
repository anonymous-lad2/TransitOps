package com.transitops.entity;

import com.transitops.entity.status.ExpenseType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "expenses")
@Getter
@Setter
public class Expense extends OrgScopedEntity {

    /** Optional when the expense is fleet-wide or not tied to a single vehicle. */
    @Column(name = "vehicle_id", length = 36)
    private String vehicleId;

    /** Optional link when the expense occurred during a trip (e.g. toll). */
    @Column(name = "trip_id", length = 36)
    private String tripId;

    @Enumerated(EnumType.STRING)
    @Column(name = "expense_type", nullable = false, length = 50)
    private ExpenseType expenseType;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(length = 300)
    private String description;

    @Column(name = "expense_date", nullable = false)
    private LocalDate expenseDate;
}
