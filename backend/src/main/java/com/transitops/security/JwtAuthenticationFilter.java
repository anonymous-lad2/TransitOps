package com.transitops.security;

import com.transitops.permission.PermissionConfig;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final PermissionConfig permissionConfig;
    private final String jwtSecret;

    public JwtAuthenticationFilter(PermissionConfig permissionConfig,
                                   @Value("${jwt.secret}") String jwtSecret) {
        this.permissionConfig = permissionConfig;
        this.jwtSecret = jwtSecret;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String path = request.getRequestURI();
        String method = request.getMethod();

        if (permissionConfig.isPublicPath(method, path)) {
            filterChain.doFilter(request, response);
            return;
        }

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Missing authorization");
            return;
        }
        String token = header.substring(7);

        Claims claims;
        try {
            claims = JwtUtils.parseToken(jwtSecret, token);
        } catch (Exception e) {
            sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Invalid token");
            return;
        }

        String jwtUserId = claims.get("user_id", String.class);
        String requestUserId = request.getParameter("user_id");

        if (requestUserId == null || !requestUserId.equals(jwtUserId)) {
            sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "User not authorized with this token");
            return;
        }

        if (permissionConfig.isNoOrgRequired(method, path)) {
            setAuthentication(claims);
            filterChain.doFilter(request, response);
            return;
        }

        String orgId = request.getParameter("org_id");
        if (orgId == null || orgId.isEmpty()) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN, "org_id is required");
            return;
        }

        @SuppressWarnings("unchecked")
        Map<String, Map<String, String>> orgPermissions = claims.get("org_permissions", Map.class);
        Map<String, String> access = orgPermissions != null ? orgPermissions.get(orgId) : null;

        if (access == null || access.isEmpty()) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN, "No access to this organization");
            return;
        }

        if (!permissionConfig.authorize(access, method, path)) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN, "Insufficient permissions");
            return;
        }

        setAuthentication(claims);
        filterChain.doFilter(request, response);
    }

    private void setAuthentication(Claims claims) {
        String userId = claims.get("user_id", String.class);
        boolean isSuperAdmin = Boolean.TRUE.equals(claims.get("is_super_admin", Boolean.class));

        List<SimpleGrantedAuthority> authorities = isSuperAdmin
                ? List.of(new SimpleGrantedAuthority("ROLE_SUPER_ADMIN"))
                : Collections.emptyList();

        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(userId, null, authorities);
        auth.setDetails(claims);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    private void sendError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.getWriter().write("{\"error\":\"" + message + "\"}");
    }
}