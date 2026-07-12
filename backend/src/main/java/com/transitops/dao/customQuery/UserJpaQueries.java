package com.transitops.dao.customQuery;

import com.transitops.dto.UserListFilterDto;
import com.transitops.entity.User;
import com.transitops.entity.UserOrganization;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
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
public class UserJpaQueries {

    @PersistenceContext
    private EntityManager entityManager;

    public Page<User> getList(UserListFilterDto filter, Pageable pageable) {
        TypedQuery<User> dataQuery = buildDataQuery(filter, pageable);
        TypedQuery<Long> countQuery = buildCountQuery(filter);
        return new PageImpl<>(dataQuery.getResultList(), pageable, countQuery.getSingleResult());
    }

    private TypedQuery<User> buildDataQuery(UserListFilterDto filter, Pageable pageable) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<User> cq = cb.createQuery(User.class);
        Root<User> root = cq.from(User.class);

        cq.select(root).distinct(true).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        cq.orderBy(QueryUtils.toOrders(pageable.getSort(), root, cb));

        TypedQuery<User> typedQuery = entityManager.createQuery(cq);
        typedQuery.setFirstResult((int) pageable.getOffset());
        typedQuery.setMaxResults(pageable.getPageSize());
        return typedQuery;
    }

    private TypedQuery<Long> buildCountQuery(UserListFilterDto filter) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Long> cq = cb.createQuery(Long.class);
        Root<User> root = cq.from(User.class);
        cq.select(cb.countDistinct(root)).where(FilterUtil.andAll(cb, buildPredicates(cb, root, filter)));
        return entityManager.createQuery(cq);
    }

    private List<Predicate> buildPredicates(
            CriteriaBuilder cb,
            Root<User> root,
            UserListFilterDto filter
    ) {
        List<Predicate> predicates = new ArrayList<>();

        if (StringUtils.hasText(filter.getId())) {
            predicates.add(cb.equal(root.get("id"), filter.getId().trim()));
        }
        if (filter.getEnabled() != null) {
            predicates.add(cb.equal(root.get("enabled"), filter.getEnabled()));
        }

        Map<String, String> likeFields = new HashMap<>();
        likeFields.put("firstName", filter.getFirstName());
        likeFields.put("lastName", filter.getLastName());
        likeFields.put("email", filter.getEmail());
        likeFields.put("phone", filter.getPhone());
        predicates.addAll(FilterUtil.createLikeFilterCriteria(cb, root, likeFields));
        predicates.addAll(FilterUtil.createSearchCriteria(
                cb, root, filter.getSearch(), "firstName", "lastName", "email", "phone"
        ));

        if (StringUtils.hasText(filter.getOrganizationId())) {
            Join<User, UserOrganization> membershipJoin = root.join("memberships", JoinType.INNER);
            predicates.add(cb.equal(
                    membershipJoin.get("organization").get("id"),
                    filter.getOrganizationId().trim()
            ));
            predicates.add(cb.equal(membershipJoin.get("enabled"), true));
        }

        return predicates;
    }
}
