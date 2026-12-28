package com.quickcourt.security;

import com.quickcourt.repository.UserRepository;
import com.quickcourt.repository.UserRepository.AuthUserRow;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        String normalized = email == null ? "" : email.trim().toLowerCase();
        AuthUserRow row = userRepository.findAuthUserByEmail(normalized)
                .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password"));

        return new CustomUserDetails(
                row.userId(),
                row.fullName(),
                row.email(),
                row.phone(),
                row.passwordHash(),
                row.role(),
                row.active()
        );
    }
}
