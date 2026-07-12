package com.transitops.dao.customQuery;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.util.StringUtils;

public final class FilterUtil {

    private FilterUtil() {
    }

    public static <T> List<Predicate> createLikeFilterCriteria(
            CriteriaBuilder cb,
            Root<T> root,
            Map<String, String> fieldValueMap
    ) {
        List<Predicate> predicates = new ArrayList<>();
        for (Map.Entry<String, String> entry : fieldValueMap.entrySet()) {
            if (StringUtils.hasText(entry.getValue())) {
                predicates.add(cb.like(
                        cb.lower(root.get(entry.getKey())),
                        "%" + entry.getValue().trim().toLowerCase() + "%"
                ));
            }
        }
        return predicates;
    }

    public static <T> List<Predicate> createSearchCriteria(
            CriteriaBuilder cb,
            Root<T> root,
            String search,
            String... fields
    ) {
        List<Predicate> predicates = new ArrayList<>();
        if (!StringUtils.hasText(search) || fields == null || fields.length == 0) {
            return predicates;
        }
        String pattern = "%" + search.trim().toLowerCase() + "%";
        List<Predicate> orPredicates = new ArrayList<>();
        for (String field : fields) {
            orPredicates.add(cb.like(cb.lower(root.get(field)), pattern));
        }
        predicates.add(cb.or(orPredicates.toArray(new Predicate[0])));
        return predicates;
    }

    public static Predicate andAll(CriteriaBuilder cb, List<Predicate> predicates) {
        if (predicates == null || predicates.isEmpty()) {
            return cb.conjunction();
        }
        return cb.and(predicates.toArray(new Predicate[0]));
    }
}
