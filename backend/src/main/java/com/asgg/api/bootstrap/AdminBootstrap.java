package com.asgg.api.bootstrap;

import com.asgg.api.config.AppProperties;
import com.asgg.api.user.Role;
import com.asgg.api.user.User;
import com.asgg.api.user.UserRepository;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates the first Super Admin from BOOTSTRAP_ADMIN_* env vars when the database has none. */
@Component
@Order(1)
class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
    private static final int MIN_PASSWORD_LENGTH = 12;

    private final AppProperties properties;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    AdminBootstrap(AppProperties properties, UserRepository users, PasswordEncoder passwordEncoder, Clock clock) {
        this.properties = properties;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        AppProperties.Bootstrap bootstrap = properties.bootstrap();
        if (bootstrap == null || bootstrap.adminEmail() == null || bootstrap.adminEmail().isBlank()) return;
        if (users.existsByRole(Role.SUPER_ADMIN)) return;

        String password = bootstrap.adminPassword();
        if (password == null || password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException("BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters.");
        }
        User admin = new User(bootstrap.adminName(), bootstrap.adminEmail(), Role.SUPER_ADMIN, null, clock.instant());
        admin.setPasswordHash(passwordEncoder.encode(password));
        users.save(admin);
        log.info("Created the first Super Admin ({}). Remove BOOTSTRAP_ADMIN_PASSWORD from the environment now.",
                admin.getEmail());
    }
}
