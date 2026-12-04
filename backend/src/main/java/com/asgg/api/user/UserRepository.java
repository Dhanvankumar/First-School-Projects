package com.asgg.api.user;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, UUID> {

    @EntityGraph(attributePaths = "school")
    Optional<User> findByEmail(String email);

    @EntityGraph(attributePaths = "school")
    Optional<User> findWithSchoolById(UUID id);

    boolean existsByEmail(String email);

    boolean existsByRole(Role role);

    @Query("select u.id from User u where u.school.id in :schoolIds")
    List<UUID> findIdsBySchoolIds(Collection<UUID> schoolIds);
}
