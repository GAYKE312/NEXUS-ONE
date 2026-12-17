package com.nexusone.controller;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/company-employees")
@CrossOrigin(origins = "http://localhost:5173")
public class CompanyEmployeeController {

    private final JdbcTemplate jdbcTemplate;

    public CompanyEmployeeController(
            @Qualifier("companyJdbcTemplate") JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public List<Map<String, Object>> getAllEmployees() {
        String sql = """
            SELECT emp_id, first_name, last_name, dept_id,
                   salary, hiredate, Company AS company, grade
            FROM employees
            ORDER BY emp_id
            """;

        return jdbcTemplate.queryForList(sql);
    }
}
