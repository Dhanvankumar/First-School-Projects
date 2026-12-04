package com.asgg.api.bootstrap;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.config.AppProperties;
import com.asgg.api.school.School;
import com.asgg.api.school.SchoolRepository;
import com.asgg.api.school.SchoolStatus;
import com.asgg.api.schoolclass.SchoolClass;
import com.asgg.api.schoolclass.SchoolClassRepository;
import com.asgg.api.user.Role;
import com.asgg.api.user.User;
import com.asgg.api.user.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Development data: a few Bihar schools, the login page's five demo accounts (password
 * Password@123) and some learning history so dashboards have something to show. Runs only when
 * app.seed-demo-data is true, never under the prod profile, and only on an empty database.
 */
@Component
@Order(2)
class DemoDataSeeder implements ApplicationRunner {

    static final String DEMO_PASSWORD = "Password@123";
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private static final String[][] PLACES = {
            {"Hajipur", "Vaishali"}, {"Danapur", "Patna"}, {"Sonpur", "Saran"}, {"Bhagalpur", "Bhagalpur"},
            {"Munger", "Munger"}, {"Buxar", "Buxar"}, {"Begusarai", "Begusarai"}, {"Ara", "Bhojpur"}};
    private static final String[] FIRST = {"Aarav", "Diya", "Rohit", "Kavya", "Ankit", "Priya", "Rahul", "Sneha",
            "Vikash", "Pooja", "Amit", "Neha", "Saurabh", "Kajal", "Manish", "Ritu"};
    private static final String[] LAST = {"Kumar", "Kumari", "Singh", "Yadav", "Paswan", "Sinha", "Jha", "Mishra"};

    private final AppProperties properties;
    private final Environment environment;
    private final SchoolRepository schools;
    private final SchoolClassRepository classes;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JdbcClient jdbc;
    private final ActivityService activity;
    private final Clock clock;

    DemoDataSeeder(AppProperties properties, Environment environment, SchoolRepository schools,
            SchoolClassRepository classes, UserRepository users, PasswordEncoder passwordEncoder, JdbcClient jdbc,
            ActivityService activity, Clock clock) {
        this.properties = properties;
        this.environment = environment;
        this.schools = schools;
        this.classes = classes;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jdbc = jdbc;
        this.activity = activity;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.seedDemoData() || environment.acceptsProfiles(Profiles.of("prod"))) return;
        if (users.count() > 0) return;

        Random random = new Random(42);
        Instant now = clock.instant();
        LocalDate today = LocalDate.now(clock.withZone(properties.zone()));
        String demoHash = passwordEncoder.encode(DEMO_PASSWORD);

        List<School> created = new ArrayList<>();
        for (int i = 0; i < PLACES.length; i++) {
            SchoolStatus status = i == 6 ? SchoolStatus.PENDING : i == 7 ? SchoolStatus.SUSPENDED : SchoolStatus.ACTIVE;
            String city = PLACES[i][0];
            created.add(schools.save(new School("GGH-" + city.substring(0, 3).toUpperCase() + "1",
                    "Ganga Ghaat Mini School, " + city, city, PLACES[i][1], "Bihar", i % 3 == 0 ? "BSEB" : "CBSE",
                    "9" + (100000000 + random.nextInt(899999999)), city.toLowerCase() + "@asgg.in", status,
                    now.minus(Duration.ofDays(200 - i * 20L)))));
        }
        School hajipur = created.getFirst();

        User superAdmin = account("Arun Kumar", "superadmin@asgg.in", Role.SUPER_ADMIN, null, demoHash, now);
        account("Ravi Kumar", "schooladmin@asgg.in", Role.SCHOOL_ADMIN, hajipur, demoHash, now);
        User teacher = account("Pooja Sharma", "teacher@asgg.in", Role.TEACHER, hajipur, demoHash, now);
        User student = account("Aditya Raj", "student@asgg.in", Role.STUDENT, hajipur, demoHash, now);
        User parent = account("Suresh Prasad", "parent@asgg.in", Role.PARENT, hajipur, demoHash, now);

        List<User> learners = new ArrayList<>(List.of(student));
        for (School school : created) {
            if (school.getStatus() == SchoolStatus.PENDING) continue;
            List<SchoolClass> schoolClasses = new ArrayList<>();
            for (String name : List.of("Class 6", "Class 7", "Class 8")) {
                schoolClasses.add(classes.save(new SchoolClass(school.getId(), name, "A", now.minus(Duration.ofDays(90)))));
            }
            if (school == hajipur) student.setClassId(schoolClasses.getFirst().getId());

            if (school != hajipur) {
                account("Admin " + school.getCity(), "admin." + school.getCity().toLowerCase() + "@asgg.in",
                        Role.SCHOOL_ADMIN, school, null, now);
            }
            for (int t = 0; t < 3 + random.nextInt(5); t++) {
                if (school == hajipur && t == 0) continue;
                account(name(random), "teacher." + UUID.randomUUID().toString().substring(0, 8) + "@asgg.in",
                        Role.TEACHER, school, null, now);
            }
            for (int s = 0; s < 18 + random.nextInt(25); s++) {
                User learner = account(name(random), "student." + UUID.randomUUID().toString().substring(0, 8) + "@asgg.in",
                        Role.STUDENT, school, null, now.minus(Duration.ofDays(random.nextInt(120))));
                learner.setClassId(schoolClasses.get(random.nextInt(schoolClasses.size())).getId());
                if (random.nextInt(3) > 0) learners.add(learner);
            }
        }
        users.flush();
        jdbc.sql("INSERT INTO guardian_links (parent_id, student_id) VALUES (:p, :s)")
                .param("p", parent.getId()).param("s", student.getId()).update();

        List<String> courseIds = jdbc.sql("SELECT id FROM courses ORDER BY sort_order").query(String.class).list();
        for (User learner : learners) {
            List<String> mine = learner == student ? List.of("upsc", "bpsc", "ssc")
                    : List.of(courseIds.get(random.nextInt(courseIds.size())));
            for (String courseId : mine) seedCourse(learner, courseId, random, today, now);
            for (int d = 0; d < 30; d++) {
                if (random.nextInt(10) < 6) activity.markActive(learner.getId(), today.minusDays(d));
            }
        }
        for (int d = 0; d < 30; d++) {
            activity.markActive(superAdmin.getId(), today.minusDays(d));
            if (d % 2 == 0) activity.markActive(teacher.getId(), today.minusDays(d));
        }

        activity.record(superAdmin.getId(), superAdmin.getFullName(), Role.SUPER_ADMIN, "registered school",
                created.get(6).getName(), created.get(6).getId(), null, now.minus(Duration.ofHours(5)));
        activity.record(superAdmin.getId(), superAdmin.getFullName(), Role.SUPER_ADMIN, "suspended school",
                created.get(7).getName(), created.get(7).getId(), "Demo data: annual compliance pending",
                now.minus(Duration.ofHours(3)));
        activity.record(teacher.getId(), teacher.getFullName(), Role.TEACHER, "created class", "Class 8 – A",
                hajipur.getId(), null, now.minus(Duration.ofMinutes(50)));

        log.info("Seeded demo data: {} schools, {} learners. Demo password: {}", created.size(), learners.size(),
                DEMO_PASSWORD);
    }

    private void seedCourse(User learner, String courseId, Random random, LocalDate today, Instant now) {
        jdbc.sql("INSERT INTO course_enrollments (student_id, course_id, enrolled_at) VALUES (:s, :c, :at)")
                .param("s", learner.getId()).param("c", courseId)
                .param("at", utc(now.minus(Duration.ofDays(40)))).update();
        List<String> lessons = jdbc.sql("SELECT id FROM lessons WHERE course_id = :c ORDER BY sort_order")
                .param("c", courseId).query(String.class).list();
        int done = random.nextInt(lessons.size() + 1);
        for (int i = 0; i < done; i++) {
            int daysAgo = Math.max(0, (done - i) * 2 - random.nextInt(2));
            OffsetDateTime at = utc(now.minus(Duration.ofDays(daysAgo)).minus(Duration.ofMinutes(random.nextInt(600))));
            LocalDate day = today.minusDays(daysAgo);
            long watched = 600 + random.nextInt(900);
            jdbc.sql("""
                    INSERT INTO lesson_progress (student_id, lesson_id, course_id, watched_seconds, completed_at, updated_at)
                    VALUES (:s, :l, :c, :w, :at, :at)
                    """).param("s", learner.getId()).param("l", lessons.get(i)).param("c", courseId)
                    .param("w", watched).param("at", at).update();
            event(learner, courseId, lessons.get(i), "WATCHED", watched, at.minusMinutes(1), day);
            event(learner, courseId, lessons.get(i), "COMPLETED", 0, at, day);
        }
    }

    private void event(User learner, String courseId, String lessonId, String type, long delta, OffsetDateTime at,
            LocalDate day) {
        jdbc.sql("""
                INSERT INTO learning_events (id, student_id, course_id, lesson_id, event_type, watch_delta_seconds,
                  occurred_at, occurred_on) VALUES (:id, :s, :c, :l, :t, :d, :at, :day)
                """).param("id", UUID.randomUUID()).param("s", learner.getId()).param("c", courseId)
                .param("l", lessonId).param("t", type).param("d", delta).param("at", at).param("day", day).update();
    }

    private User account(String name, String email, Role role, School school, String passwordHash, Instant now) {
        User user = new User(name, email, role, school, now);
        user.setPasswordHash(passwordHash);
        return users.save(user);
    }

    private static String name(Random random) {
        return FIRST[random.nextInt(FIRST.length)] + " " + LAST[random.nextInt(LAST.length)];
    }

    private static OffsetDateTime utc(Instant instant) {
        return OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
    }
}
