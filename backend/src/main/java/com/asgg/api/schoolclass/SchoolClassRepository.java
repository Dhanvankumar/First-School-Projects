package com.asgg.api.schoolclass;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SchoolClassRepository extends JpaRepository<SchoolClass, UUID> {

    @Query("select c from SchoolClass c where c.schoolId = :schoolId order by c.nameKey, c.section")
    List<SchoolClass> findForSchool(UUID schoolId);

    @Query("select count(c) > 0 from SchoolClass c where c.schoolId = :schoolId and c.nameKey = :nameKey "
            + "and c.section = :section")
    boolean exists(UUID schoolId, String nameKey, String section);
}
