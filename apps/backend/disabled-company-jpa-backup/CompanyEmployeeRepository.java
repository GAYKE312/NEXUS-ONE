package com.nexusone.repository;

import com.nexusone.entity.CompanyEmployee;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyEmployeeRepository
        extends JpaRepository<CompanyEmployee, Integer> {
}
