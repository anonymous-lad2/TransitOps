package com.transitops.dao.customQuery;

import com.transitops.dto.FuelLogListFilterDto;
import com.transitops.entity.FuelLog;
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
public class FuelLogJpaQueries {

    @PersistenceContext
    private EntityManager entityManager;

    public Page<FuelLog> getList(FuelLogListFilterDto filter, Pageable pageable) {
        TypedQuery<FuelLog> dataQuery = buildQuery(filter, pageable);
        TypedQuery<Long> countQuery = buildCountQuery(filter);
        return new PageImpl<>(dataQuery.getResultList(), pageable, countQuery.getSingleResult());
    }

    private TypedQuery<FuelLog> buildQuery(FuelLogListFilterDto filter, Pageable pageable) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<FuelLog> cq = cb.createQuery(FuelLog.class);
        Root<FuelLog> root = cq.from(FuelLog.class);

        cq.select(root).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        cq.orderBy(QueryUtils.toOrders(pageable.getSort(), root, cb));

        TypedQuery<FuelLog> typedQuery = entityManager.createQuery(cq);
        typedQuery.setFirstResult((int) pageable.getOffset());
        typedQuery.setMaxResults(pageable.getPageSize());
        return typedQuery;
    }

    private TypedQuery<Long> buildCountQuery(FuelLogListFilterDto filter) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Long> cq = cb.createQuery(Long.class);
        Root<FuelLog> root = cq.from(FuelLog.class);
        cq.select(cb.count(root)).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        return entityManager.createQuery(cq);
    }

    private List<Predicate> buildPredicates(
            CriteriaBuilder cb,
            Root<FuelLog> root,
            FuelLogListFilterDto filter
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
        if (filter.getFuelDateFrom() != null) {
            predicates.add(cb.greaterThanOrEqualTo(root.get("fuelDate"), filter.getFuelDateFrom()));
        }
        if (filter.getFuelDateTo() != null) {
            predicates.add(cb.lessThanOrEqualTo(root.get("fuelDate"), filter.getFuelDateTo()));
        }

        predicates.addAll(FilterUtil.createSearchCriteria(cb, root, filter.getSearch(), "notes"));

        return predicates;
    }
}
