package com.transitops.service;

import com.transitops.dao.UserDao;
import com.transitops.dao.UserOrganizationDao;
import com.transitops.dao.customQuery.UserJpaQueries;
import com.transitops.dto.AuthLoginRequest;
import com.transitops.dto.AuthRegisterRequest;
import com.transitops.dto.AuthResponse;
import com.transitops.dto.UserCreateDto;
import com.transitops.dto.UserDto;
import com.transitops.dto.UserListFilterDto;
import com.transitops.entity.Organization;
import com.transitops.entity.User;
import com.transitops.entity.UserOrganization;
import com.transitops.exception.ConflictException;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.UserMapper;
import com.transitops.permission.PermissionConfig;
import com.transitops.security.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class UserService {

    private final UserDao userDao;
    private final UserOrganizationDao userOrganizationDao;
    private final UserJpaQueries userJpaQueries;
    private final OrganizationService organizationService;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final PermissionConfig permissionConfig;

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Transactional(readOnly = true)
    public UserDto get(String id) {
        return userMapper.toDto(findEntity(id));
    }

    @Transactional(readOnly = true)
    public Page<UserDto> getList(UserListFilterDto filter, Pageable pageable) {
        return userJpaQueries.getList(filter, pageable).map(userMapper::toDto);
    }

    public UserDto create(UserCreateDto dto) {
        String email = dto.getEmail().trim().toLowerCase();
        if (userDao.existsByEmail(email)) {
            throw new ConflictException("Email already registered: " + email);
        }

        User entity = new User();
        entity.setFirstName(dto.getFirstName().trim());
        entity.setLastName(dto.getLastName().trim());
        entity.setEmail(email);
        entity.setPasswordHash(passwordEncoder.encode(dto.getPassword()));
        entity.setEnabled(true);

        User saved = userDao.save(entity);
        return userMapper.toDto(findEntity(saved.getId()));
    }

    public UserDto update(String id, UserDto dto) {
        User entity = findEntity(id);
        String email = dto.getEmail().trim().toLowerCase();
        if (!entity.getEmail().equals(email) && userDao.existsByEmail(email)) {
            throw new ConflictException("Email already registered: " + email);
        }

        dto.setEmail(email);
        userMapper.apply(dto, entity);
        if (StringUtils.hasText(dto.getPassword())) {
            entity.setPasswordHash(passwordEncoder.encode(dto.getPassword()));
        }
        userDao.save(entity);

        if (StringUtils.hasText(dto.getOrganizationId())) {
            addMembershipIfMissing(entity, dto.getOrganizationId());
        }

        return userMapper.toDto(findEntity(id));
    }

    public void delete(String id) {
        if (!userDao.existsById(id)) {
            throw new ResourceNotFoundException("User not found: " + id);
        }
        userDao.deleteById(id);
    }

    public UserDto addToOrganization(String userId, String organizationId) {
        User user = findEntity(userId);
        addMembershipIfMissing(user, organizationId);
        return userMapper.toDto(findEntity(userId));
    }

    private void addMembershipIfMissing(User user, String organizationId) {
        boolean exists = userOrganizationDao
                .findByUser_IdAndOrganization_Id(user.getId(), organizationId)
                .isPresent();
        if (!exists) {
            addMembership(user, organizationId);
        }
    }

    private void addMembership(User user, String organizationId) {
        Organization organization = organizationService.findEntity(organizationId);
        UserOrganization membership = new UserOrganization();
        membership.setUser(user);
        membership.setOrganization(organization);
        membership.setEnabled(true);
        // First membership gets admin so the creator can manage the org.
        membership.setRole("admin");
        userOrganizationDao.save(membership);
    }

    public AuthResponse register(AuthRegisterRequest request) {
        UserCreateDto dto = new UserCreateDto();
        dto.setFirstName(request.getFirstName().trim());
        String lastName = request.getLastName() != null ? request.getLastName().trim() : "";
        dto.setLastName(lastName.isEmpty() ? "-" : lastName);
        dto.setEmail(request.getEmail().trim().toLowerCase());
        dto.setPassword(request.getPassword());

        UserDto user = create(dto);
        String token = JwtUtils.generateToken(jwtSecret, user.getId(), false, Map.of());
        return new AuthResponse(user, token);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(AuthLoginRequest request) {
        User user = userDao.findByEmail(request.getEmail().trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ResourceNotFoundException("Invalid credentials");
        }

        Map<String, Map<String, String>> orgPermissions = new LinkedHashMap<>();
        for (UserOrganization membership : user.getMemberships()) {
            Map<String, String> features = new LinkedHashMap<>();
            String role = membership.getRole() != null ? membership.getRole() : "viewer";
            for (String feature : permissionConfig.getFeatureNames()) {
                features.put(feature, role);
            }
            orgPermissions.put(membership.getOrganization().getId(), features);
        }

        String token = JwtUtils.generateToken(jwtSecret, user.getId(), false, orgPermissions);
        return new AuthResponse(userMapper.toDto(user), token);
    }

    public User findEntity(String id) {
        return userDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }
}
