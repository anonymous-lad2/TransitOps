package com.transitops.permission;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.yaml.snakeyaml.Yaml;

import java.io.InputStream;
import java.util.*;

@Component
public class PermissionConfig {

    private static final Logger log = LoggerFactory.getLogger(PermissionConfig.class);

    public static final String API_PREFIX = "/api/v1";
    public static final String API_PREFIX_LEGACY = "/api";

    private final Map<String, Map<String, List<String>>> features = new LinkedHashMap<>();
    private final Map<String, EndpointInfo> endpoints = new LinkedHashMap<>();

    @PostConstruct
    public void init() {
        loadEndpoints();
        loadFeatures();
        logConfigs();
    }

    @SuppressWarnings("unchecked")
    private void loadEndpoints() {
        Yaml yaml = new Yaml();
        InputStream in = getClass().getClassLoader().getResourceAsStream("permissions/endpoints.yml");
        if (in == null) {
            throw new IllegalStateException("permissions/endpoints.yml not found on classpath");
        }
        Map<String, Object> data = yaml.load(in);
        Map<String, Object> node = (Map<String, Object>) data.get("endpoints");
        if (node != null) {
            walkEndpoints(node, "", endpoints);
        }
    }

    @SuppressWarnings("unchecked")
    private void walkEndpoints(Map<String, Object> node, String prefix, Map<String, EndpointInfo> out) {
        for (Map.Entry<String, Object> entry : node.entrySet()) {
            String key = entry.getKey();
            Object val = entry.getValue();
            if (!(val instanceof Map)) continue;

            Map<String, Object> m = (Map<String, Object>) val;
            if (m.containsKey("method")) {
                String fullKey = prefix.isEmpty() ? key : prefix + "." + key;
                EndpointInfo info = new EndpointInfo(
                        (String) m.get("method"),
                        (String) m.get("path"),
                        Boolean.TRUE.equals(m.get("public")),
                        !Boolean.TRUE.equals(m.get("checkOrgId")) && m.containsKey("checkOrgId")
                );
                out.put(fullKey, info);
            } else {
                String newPrefix = prefix.isEmpty() ? key : prefix + "." + key;
                walkEndpoints(m, newPrefix, out);
            }
        }
    }

    @SuppressWarnings("unchecked")
    private void loadFeatures() {
        Yaml yaml = new Yaml();
        InputStream in = getClass().getClassLoader().getResourceAsStream("permissions/features.yml");
        if (in == null) {
            throw new IllegalStateException("permissions/features.yml not found on classpath");
        }
        Map<String, Object> data = yaml.load(in);
        Map<String, Object> featuresNode = (Map<String, Object>) data.get("features");
        if (featuresNode == null) return;

        for (Map.Entry<String, Object> entry : featuresNode.entrySet()) {
            String featureName = entry.getKey();
            Map<String, Object> featureDef = (Map<String, Object>) entry.getValue();
            Map<String, Object> levelsNode = (Map<String, Object>) featureDef.get("levels");
            Map<String, List<String>> levels = new LinkedHashMap<>();
            for (Map.Entry<String, Object> levelEntry : levelsNode.entrySet()) {
                String levelName = levelEntry.getKey();
                List<String> permissions = (List<String>) levelEntry.getValue();
                levels.put(levelName, permissions != null ? permissions : List.of());
            }
            features.put(featureName, levels);
        }
    }

    private void logConfigs() {
        log.info("=== Features ===");
        for (var f : features.entrySet()) {
            log.info("  {}: {}", f.getKey(), String.join(", ", f.getValue().keySet()));
        }
        log.info("=== Endpoints ===");
        for (var e : endpoints.entrySet()) {
            log.info(String.format("  %-40s %-6s %-30s public=%s",
                    e.getKey(), e.getValue().method(), e.getValue().path(), e.getValue().isPublic()));
        }
    }

    // ── Public API ────────────────────────────────────────────────────────────

    public boolean isPublicPath(String method, String requestPath) {
        EndpointInfo info = findEndpoint(method, requestPath);
        return info != null && info.isPublic();
    }

    public boolean isKnownPath(String method, String requestPath) {
        return findEndpoint(method, requestPath) != null;
    }

    public EndpointInfo findEndpoint(String method, String requestPath) {
        String normalized = stripPrefix(requestPath);
        for (EndpointInfo info : endpoints.values()) {
            if (info.method().equalsIgnoreCase(method) && pathMatches(info.path(), normalized)) {
                return info;
            }
        }
        return null;
    }

    public boolean isNoOrgRequired(String method, String requestPath) {
        String normalized = stripPrefix(requestPath);
        for (EndpointInfo info : endpoints.values()) {
            if (info.method().equalsIgnoreCase(method) && pathMatches(info.path(), normalized)) {
                return info.noOrgCheck();
            }
        }
        return false;
    }

    public boolean authorize(Map<String, String> access, String method, String requestPath) {
        for (Map.Entry<String, String> e : access.entrySet()) {
            if (hasAccess(e.getKey(), e.getValue(), method, requestPath)) {
                return true;
            }
        }
        return false;
    }

    public boolean hasAccess(String feature, String level, String method, String requestPath) {
        if ("*".equals(feature) && "*".equals(level)) {
            return true;
        }

        List<String> perms = resolveFeaturePermissions(feature, level);
        if (perms == null) return false;

        String normalized = stripPrefix(requestPath);
        for (String perm : perms) {
            EndpointInfo info = endpoints.get(perm);
            if (info != null && info.method().equalsIgnoreCase(method) && pathMatches(info.path(), normalized)) {
                return true;
            }
        }
        return false;
    }

    public List<String> resolveFeaturePermissions(String feature, String level) {
        Map<String, List<String>> levels = features.get(feature);
        if (levels == null) return null;
        return levels.get(level);
    }

    public Set<String> getFeatureNames() {
        return features.keySet();
    }

    public void validateAccess(Map<String, String> access) {
        for (Map.Entry<String, String> e : access.entrySet()) {
            Map<String, List<String>> levels = features.get(e.getKey());
            if (levels == null) {
                throw new IllegalArgumentException("unknown feature: " + e.getKey());
            }
            if (!levels.containsKey(e.getValue())) {
                throw new IllegalArgumentException("unknown level " + e.getValue() + " for feature " + e.getKey());
            }
        }
    }

    public boolean pathMatches(String template, String requestPath) {
        if (template.endsWith("/**")) {
            String prefix = template.substring(0, template.length() - 3);
            return requestPath.startsWith(prefix);
        }

        String[] templateParts = template.split("/");
        String[] requestParts = requestPath.split("/");

        if (templateParts.length != requestParts.length) return false;

        for (int i = 0; i < templateParts.length; i++) {
            String t = templateParts[i];
            if (t.startsWith("{") && t.endsWith("}")) continue;
            if (!t.equals(requestParts[i])) return false;
        }
        return true;
    }

    private String stripPrefix(String path) {
        if (path.startsWith(API_PREFIX)) {
            return path.substring(API_PREFIX.length());
        }
        if (path.startsWith(API_PREFIX_LEGACY)) {
            return path.substring(API_PREFIX_LEGACY.length());
        }
        return path;
    }

    // ── Inner types ───────────────────────────────────────────────────────────

    public record EndpointInfo(String method, String path, boolean isPublic, boolean noOrgCheck) {}
}
