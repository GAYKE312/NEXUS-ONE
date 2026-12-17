package com.nexusone.config;

import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

@Configuration
public class CompanyDatabaseConfig {

    @Value("${company.datasource.url}")
    private String url;

    @Value("${company.datasource.username}")
    private String username;

    @Value("${company.datasource.password}")
    private String password;

    @Bean(name = "companyDataSource")
    public DataSource companyDataSource() {
        DriverManagerDataSource dataSource = new DriverManagerDataSource();
        dataSource.setDriverClassName("com.mysql.cj.jdbc.Driver");
        dataSource.setUrl(url);
        dataSource.setUsername(username);
        dataSource.setPassword(password);
        return dataSource;
    }

    @Bean(name = "companyJdbcTemplate")
    public JdbcTemplate companyJdbcTemplate() {
        return new JdbcTemplate(companyDataSource());
    }
}
