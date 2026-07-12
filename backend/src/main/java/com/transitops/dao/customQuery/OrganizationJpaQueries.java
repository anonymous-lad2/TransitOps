package com.transitops.dao.customQuery;

import com.transitops.dto.OrganizationListFilterDto;
import com.transitops.entity.Organization;
import com.transitops.entity.UserOrganization;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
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
public class OrganizationJpaQueries {

    @PersistenceContext
    private EntityManager entityManager;

    public Page<Organization> getList(OrganizationListFilterDto filter, Pageable pageable) {
        TypedQuery<Organization> dataQuery = buildQuery(filter, pageable);
        TypedQuery<Long> countQuery = buildCountQuery(filter);
        return new PageImpl<>(dataQuery.getResultList(), pageable, countQuery.getSingleResult());
    }

    private TypedQuery<Organization> buildQuery(
            OrganizationListFilterDto filter,
            Pageable pageable
    ) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Organization> cq = cb.createQuery(Organization.class);
        Root<Organization> root = cq.from(Organization.class);

        cq.select(root).where(FilterUtil.andAll(cb, buildPredicates(cb, cq, root, filter)));
        cq.orderBy(QueryUtils.toOrders(pageable.getSort(), root, cb));

        TypedQuery<Organization> typedQuery = entityManager.createQuery(cq);
        typedQuery.setFirstResult((int) pageable.getOffset());
        typedQuery.setMaxResults(pageable.getPageSize());
        return typedQuery;
    }

    private TypedQuery<Long> buildCountQuery(OrganizationListFilterDto filter) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Long> cq = cb.createQuery(Long.class);
        Root<Organization> root = cq.from(Organization.class);
        cq.select(cb.count(root)).where(FilterUtil.andAll(cb, buildPredicates(cb, cq, root, filter)));
        return entityManager.createQuery(cq);
    }

    private List<Predicate> buildPredicates(
            CriteriaBuilder cb,
            CriteriaQuery<?> cq,
            Root<Organization> root,
            OrganizationListFilterDto filter
    ) {
        List<Predicate> predicates = new ArrayList<>();

        if (StringUtils.hasText(filter.getId())) {
            predicates.add(cb.equal(root.get("id"), filter.getId().trim()));
        }
        if (filter.getEnabled() != null) {
            predicates.add(cb.equal(root.get("enabled"), filter.getEnabled()));
        }

        Map<String, String> likeFields = new HashMap<>();
        likeFields.put("name", filter.getName());
        likeFields.put("timezone", filter.getTimezone());
        likeFields.put("country", filter.getCountry());
        likeFields.put("mobileNumber", filter.getMobileNumber());
        predicates.addAll(FilterUtil.createLikeFilterCriteria(cb, root, likeFields));
        predicates.addAll(FilterUtil.createSearchCriteria(
                cb, root, filter.getSearch(), "name", "country", "mobileNumber", "timezone"
        ));

        if (StringUtils.hasText(filter.getMemberUserId())) {
            Subquery<String> membershipIds = cq.subquery(String.class);
            Root<UserOrganization> membership = membershipIds.from(UserOrganization.class);
            membershipIds.select(membership.get("organization").get("id")).where(
                    cb.equal(membership.get("user").get("id"), filter.getMemberUserId().trim()),
                    cb.isTrue(membership.get("enabled"))
            );
            predicates.add(root.get("id").in(membershipIds));
        }

        return predicates;
    }
}
