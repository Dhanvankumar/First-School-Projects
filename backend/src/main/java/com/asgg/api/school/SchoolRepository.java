package com.asgg.api.school;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface SchoolRepository extends JpaRepository<School, UUID>, JpaSpecificationExecutor<School> {

    boolean existsByCode(String code);

    List<School> findAllByOrderByNameAsc();
}
