package com.transitops.dao.customQuery;

import com.transitops.dto.VehicleListFilterDto;
import com.transitops.entity.Vehicle;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.query.QueryUtils;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

@Repository
public class VehicleJpaQueries {

    @PersistenceContext
    private EntityManager entityManager;

    public Page<Vehicle> getList(VehicleListFilterDto filter, Pageable pageable) {
        TypedQuery<Vehicle> dataQuery = buildQuery(filter, pageable);
        TypedQuery<Long> countQuery = buildCountQuery(filter);
        return new PageImpl<>(dataQuery.getResultList(), pageable, countQuery.getSingleResult());
    }

    private TypedQuery<Vehicle> buildQuery(VehicleListFilterDto filter, Pageable pageable) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Vehicle> cq = cb.createQuery(Vehicle.class);
        Root<Vehicle> root = cq.from(Vehicle.class);

        cq.select(root).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        cq.orderBy(QueryUtils.toOrders(pageable.getSort(), root, cb));

        TypedQuery<Vehicle> typedQuery = entityManager.createQuery(cq);
        typedQuery.setFirstResult((int) pageable.getOffset());
        typedQuery.setMaxResults(pageable.getPageSize());
        return typedQuery;
    }

    private TypedQuery<Long> buildCountQuery(VehicleListFilterDto filter) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Long> cq = cb.createQuery(Long.class);
        Root<Vehicle> root = cq.from(Vehicle.class);
        cq.select(cb.count(root)).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        return entityManager.createQuery(cq);
    }

    private List<Predicate> buildPredicates(
            CriteriaBuilder cb,
            Root<Vehicle> root,
            VehicleListFilterDto filter
    ) {
        List<Predicate> predicates = new ArrayList<>();

        if (StringUtils.hasText(filter.getOrganizationId())) {
            predicates.add(cb.equal(root.get("organizationId"), filter.getOrganizationId().trim()));
        }
        if (StringUtils.hasText(filter.getId())) {
            predicates.add(cb.equal(root.get("id"), filter.getId().trim()));
        }
        if (filter.getStatus() != null) {
            predicates.add(cb.equal(root.get("status"), filter.getStatus()));
        }

        Map<String, String> likeFields = new HashMap<>();
        likeFields.put("registrationNumber", filter.getRegistrationNumber());
        likeFields.put("name", filter.getName());
        likeFields.put("type", filter.getType());
        likeFields.put("region", filter.getRegion());
        predicates.addAll(FilterUtil.createLikeFilterCriteria(cb, root, likeFields));
        predicates.addAll(FilterUtil.createSearchCriteria(
                cb, root, filter.getSearch(),
                "registrationNumber", "name", "type", "region"
        ));

        return predicates;
    }
}
