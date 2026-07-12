package com.transitops.dao.customQuery;

import com.transitops.dto.ExpenseListFilterDto;
import com.transitops.entity.Expense;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.query.QueryUtils;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

@Repository
public class ExpenseJpaQueries {

    @PersistenceContext
    private EntityManager entityManager;

    public Page<Expense> getList(ExpenseListFilterDto filter, Pageable pageable) {
        TypedQuery<Expense> dataQuery = buildQuery(filter, pageable);
        TypedQuery<Long> countQuery = buildCountQuery(filter);
        return new PageImpl<>(dataQuery.getResultList(), pageable, countQuery.getSingleResult());
    }

    private TypedQuery<Expense> buildQuery(ExpenseListFilterDto filter, Pageable pageable) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Expense> cq = cb.createQuery(Expense.class);
        Root<Expense> root = cq.from(Expense.class);

        cq.select(root).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        cq.orderBy(QueryUtils.toOrders(pageable.getSort(), root, cb));

        TypedQuery<Expense> typedQuery = entityManager.createQuery(cq);
        typedQuery.setFirstResult((int) pageable.getOffset());
        typedQuery.setMaxResults(pageable.getPageSize());
        return typedQuery;
    }

    private TypedQuery<Long> buildCountQuery(ExpenseListFilterDto filter) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Long> cq = cb.createQuery(Long.class);
        Root<Expense> root = cq.from(Expense.class);
        cq.select(cb.count(root)).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        return entityManager.createQuery(cq);
    }

    private List<Predicate> buildPredicates(
            CriteriaBuilder cb,
            Root<Expense> root,
            ExpenseListFilterDto filter
    ) {
        List<Predicate> predicates = new ArrayList<>();

        if (StringUtils.hasText(filter.getOrganizationId())) {
            predicates.add(cb.equal(root.get("organizationId"), filter.getOrganizationId().trim()));
        }
        if (StringUtils.hasText(filter.getId())) {
            predicates.add(cb.equal(root.get("id"), filter.getId().trim()));
        }
        if (StringUtils.hasText(filter.getVehicleId())) {
            predicates.add(cb.equal(root.get("vehicleId"), filter.getVehicleId().trim()));
        }
        if (StringUtils.hasText(filter.getTripId())) {
            predicates.add(cb.equal(root.get("tripId"), filter.getTripId().trim()));
        }
        if (filter.getExpenseType() != null) {
            predicates.add(cb.equal(root.get("expenseType"), filter.getExpenseType()));
        }
        if (filter.getExpenseDateFrom() != null) {
            predicates.add(cb.greaterThanOrEqualTo(root.get("expenseDate"), filter.getExpenseDateFrom()));
        }
        if (filter.getExpenseDateTo() != null) {
            predicates.add(cb.lessThanOrEqualTo(root.get("expenseDate"), filter.getExpenseDateTo()));
        }

        predicates.addAll(FilterUtil.createSearchCriteria(cb, root, filter.getSearch(), "description"));

        return predicates;
    }
}
