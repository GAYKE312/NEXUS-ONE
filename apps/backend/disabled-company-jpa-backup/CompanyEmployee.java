package com.nexusone.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "employees", schema = "employee")
public class CompanyEmployee {

    @Id
    @Column(name = "emp_id")
    private Integer empId;

    @Column(name = "first_name")
    private String firstName;

    @Column(name = "last_name")
    private String lastName;

    @Column(name = "dept_id")
    private Integer deptId;

    private BigDecimal salary;

    private LocalDate hiredate;

    @Column(name = "Company")
    private String company;

    private String grade;

    public CompanyEmployee() {}

    public Integer getEmpId() { return empId; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public Integer getDeptId() { return deptId; }
    public BigDecimal getSalary() { return salary; }
    public LocalDate getHiredate() { return hiredate; }
    public String getCompany() { return company; }
    public String getGrade() { return grade; }
}
