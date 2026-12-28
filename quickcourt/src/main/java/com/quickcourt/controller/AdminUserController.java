package com.quickcourt.controller;

import com.quickcourt.dto.AdminUserResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.dto.UpdateUserStatusRequest;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.repository.UserRepository;
import com.quickcourt.security.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private static final int MAX_PAGE_SIZE = 50;
    private final UserRepository userRepository;

    public AdminUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<AdminUserResponse>> listUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        List<AdminUserResponse> items = userRepository.findForAdmin(role, active, query, safePage, safeSize);
        long total = userRepository.countForAdmin(role, active, query);
        return ResponseEntity.ok(PagedResponse.of(items, safePage, safeSize, total));
    }

    @PatchMapping("/{userId}/status")
    public ResponseEntity<AdminUserResponse> updateUserStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails currentAdmin
    ) {
        if (currentAdmin != null && currentAdmin.getUserId().equals(userId) && !request.getActive()) {
            throw new ForbiddenOperationException("You cannot deactivate your own admin account");
        }

        int updated = userRepository.updateActiveStatus(userId, request.getActive());
        if (updated == 0) {
            throw new ResourceNotFoundException("User not found with ID: " + userId);
        }

        return ResponseEntity.ok(
                userRepository.findAdminUserById(userId)
                        .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId))
        );
    }
}
