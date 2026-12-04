package com.planora.config;

import com.planora.entity.Role;
import com.planora.entity.RoleName;
import com.planora.entity.User;
import com.planora.entity.UserStatus;
import com.planora.repository.RoleRepository;
import com.planora.repository.UserRepository;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${planora.seed.admin.enabled:true}")
    private boolean seedAdminEnabled;

    @Value("${planora.seed.admin.email:admin@planora.in}")
    private String seedAdminEmail;

    @Value("${planora.seed.admin.password:ChangeMeAdmin@2026}")
    private String seedAdminPassword;

    public DataSeeder(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Role userRole = roleRepository.findByName(RoleName.ROLE_USER)
                .orElseGet(() -> roleRepository.save(new Role(RoleName.ROLE_USER)));
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
                .orElseGet(() -> roleRepository.save(new Role(RoleName.ROLE_ADMIN)));

        if (seedAdminEnabled && seedAdminEmail != null && !seedAdminEmail.isBlank()) {
            String normalized = seedAdminEmail.trim().toLowerCase(Locale.ROOT);
            if (!userRepository.existsByEmailIgnoreCase(normalized)) {
                User admin = new User();
                admin.setFullName("Planora Platform Admin");
                admin.setEmail(normalized);
                admin.setPasswordHash(passwordEncoder.encode(seedAdminPassword));
                admin.setCompany("Planora");
                admin.setJobTitle("System Administrator");
                admin.setStatus(UserStatus.ACTIVE);
                admin.getRoles().add(userRole);
                admin.getRoles().add(adminRole);
                userRepository.save(admin);
            }
        }
    }
}
