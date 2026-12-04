package com.planora.config;

import com.planora.entity.Plan;
import com.planora.entity.Role;
import com.planora.entity.RoleName;
import com.planora.entity.User;
import com.planora.entity.UserStatus;
import com.planora.repository.PlanRepository;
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
    private final PlanRepository planRepository;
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
            PlanRepository planRepository,
            PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.planRepository = planRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedRolesAndAdmin();
        seedPlans();
    }

    private void seedRolesAndAdmin() {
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

    private void seedPlans() {
        createPlanIfMissing(
                "STARTER",
                "Starter",
                "For individuals and early projects getting organized with calm, structured workflows.",
                0,
                0,
                0,
                "3 projects",
                "1 member",
                1,
                "Community support",
                "Free forever",
                false,
                1,
                "[\"3 projects\",\"Basic task management\",\"1 GB storage\",\"Community support\"]");

        createPlanIfMissing(
                "PROFESSIONAL",
                "Professional",
                "For growing product teams managing active roadmaps, milestones, and cross-functional releases.",
                799,
                599,
                7188,
                "Unlimited",
                "10 team members",
                50,
                "Priority support",
                "Most Popular",
                true,
                2,
                "[\"Unlimited projects\",\"Advanced task management\",\"50 GB storage\",\"Priority support\",\"Advanced analytics\",\"10 team members\"]");

        createPlanIfMissing(
                "BUSINESS",
                "Business",
                "For multi-team organizations needing custom workflows, executive reporting, and dedicated onboarding.",
                1499,
                1124,
                13488,
                "Unlimited",
                "Unlimited members",
                500,
                "Dedicated support",
                "Best Value",
                false,
                3,
                "[\"Unlimited team members\",\"500 GB storage\",\"Custom workflows\",\"Dedicated support\",\"Performance reports\",\"Advanced permissions\"]");
    }

    private void createPlanIfMissing(
            String code,
            String name,
            String description,
            int monthlyPriceInr,
            int yearlyMonthlyEquivalentInr,
            int yearlyTotalInr,
            String maxProjects,
            String maxMembers,
            int storageGb,
            String supportTier,
            String badgeText,
            boolean featured,
            int displayOrder,
            String featuresJson) {
        if (planRepository.existsByCodeIgnoreCase(code)) {
            return;
        }
        Plan plan = new Plan();
        plan.setCode(code);
        plan.setName(name);
        plan.setDescription(description);
        plan.setMonthlyPriceInr(monthlyPriceInr);
        plan.setYearlyMonthlyEquivalentInr(yearlyMonthlyEquivalentInr);
        plan.setYearlyTotalInr(yearlyTotalInr);
        plan.setMaxProjects(maxProjects);
        plan.setMaxMembers(maxMembers);
        plan.setStorageGb(storageGb);
        plan.setSupportTier(supportTier);
        plan.setBadgeText(badgeText);
        plan.setFeatured(featured);
        plan.setActive(true);
        plan.setDisplayOrder(displayOrder);
        plan.setFeaturesJson(featuresJson);
        planRepository.save(plan);
    }
}
