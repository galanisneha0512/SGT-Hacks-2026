package com.quickcourt.controller;

import com.quickcourt.dto.AdminUserResponse;
import com.quickcourt.exception.ConflictException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.repository.UserRepository;
import com.quickcourt.repository.UserRepository.PlayerDirectoryItem;
import com.quickcourt.security.CustomUserDetails;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Locale;
import java.util.Set;

@RestController
@RequestMapping("/api/users")
public class UserProfileController {

    private static final Set<String> VALID_SKILLS = Set.of("BEGINNER", "INTERMEDIATE", "ADVANCED");

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required") @Size(max = 100) String fullName,
            @Email(message = "Enter a valid email address") @Size(max = 150) String email,
            @Size(max = 20) String phone,
            String skillLevel
    ) {}

    private final UserRepository userRepository;
    private final SecurityContextRepository securityContextRepository;

    public UserProfileController(
            UserRepository userRepository,
            SecurityContextRepository securityContextRepository
    ) {
        this.userRepository = userRepository;
        this.securityContextRepository = securityContextRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<AdminUserResponse> getProfile(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(
                userRepository.findAdminUserById(user.getUserId())
                        .orElseThrow(() -> new ResourceNotFoundException("User not found"))
        );
    }

    @GetMapping("/players")
    public ResponseEntity<List<PlayerDirectoryItem>> listPlayers(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) String skillLevel,
            @RequestParam(required = false) String query
    ) {
        return ResponseEntity.ok(
                userRepository.findActivePlayers(user.getUserId(), skillLevel, query)
        );
    }

    @PutMapping("/me")
    public ResponseEntity<AdminUserResponse> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            @AuthenticationPrincipal CustomUserDetails user,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String email = (request.email() == null || request.email().isBlank())
                ? user.getEmail()
                : request.email().trim().toLowerCase(Locale.ROOT);

        if (!email.equalsIgnoreCase(user.getEmail())
                && userRepository.existsByEmailExcludingUser(email, user.getUserId())) {
            throw new ConflictException("An account with this email already exists");
        }

        String skill = null;
        if (request.skillLevel() != null && !request.skillLevel().isBlank()) {
            skill = request.skillLevel().trim().toUpperCase(Locale.ROOT);
            if (!VALID_SKILLS.contains(skill)) {
                throw new IllegalArgumentException("skillLevel must be BEGINNER, INTERMEDIATE, or ADVANCED");
            }
        }

        String phone = (request.phone() == null || request.phone().isBlank())
                ? null
                : request.phone().trim();
        String fullName = request.fullName().trim();

        userRepository.updateProfile(user.getUserId(), fullName, email, phone, skill);

        // Refresh Spring Security session principal so /api/auth/me reflects the updated email immediately
        CustomUserDetails updatedPrincipal = new CustomUserDetails(
                user.getUserId(),
                fullName,
                email,
                phone,
                user.getPassword(),
                user.getRole(),
                user.isEnabled()
        );
        Authentication refreshedAuth = UsernamePasswordAuthenticationToken.authenticated(
                updatedPrincipal, null, updatedPrincipal.getAuthorities()
        );
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(refreshedAuth);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        return ResponseEntity.ok(
                userRepository.findAdminUserById(user.getUserId())
                        .orElseThrow(() -> new ResourceNotFoundException("User not found"))
        );
    }
}
