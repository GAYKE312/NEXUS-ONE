package com.nexusone.repository;

import com.nexusone.entity.FinanceEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FinanceEntryRepository extends JpaRepository<FinanceEntry, Long> {
}
