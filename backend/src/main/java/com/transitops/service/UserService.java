package com.transitops.service;

import com.transitops.dao.UserDao;
import com.transitops.dao.UserOrganizationDao;
import com.transitops.dao.customQuery.UserJpaQueries;
import com.transitops.dto.UserDto;
import com.transitops.dto.UserListFilterDto;
import com.transitops.entity.Organization;
import com.transitops.entity.User;
import com.transitops.entity.UserOrganization;
import com.transitops.exception.ConflictException;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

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

    @Transactional(readOnly = true)
    public UserDto get(String id) {
        return userMapper.toDto(findEntity(id));
    }

    @Transactional(readOnly = true)
    public Page<UserDto> getList(UserListFilterDto filter, Pageable pageable) {
        return userJpaQueries.getList(filter, pageable).map(userMapper::toDto);
    }

    public UserDto create(UserDto dto) {
        if (!StringUtils.hasText(dto.getPassword())) {
            throw new IllegalArgumentException("Password is required");
        }
        String email = dto.getEmail().trim().toLowerCase();
        if (userDao.existsByEmail(email)) {
            throw new ConflictException("Email already registered: " + email);
        }

        dto.setEmail(email);
        User entity = userMapper.toEntity(dto, passwordEncoder.encode(dto.getPassword()));
        User saved = userDao.save(entity);

        if (StringUtils.hasText(dto.getOrganizationId())) {
            addMembership(saved, dto.getOrganizationId());
        }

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
        userOrganizationDao.save(membership);
    }

    public User findEntity(String id) {
        return userDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }
}
