package com.nexusone.controller;

import com.nexusone.entity.Organization;
import com.nexusone.repository.OrganizationRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/organizations")
public class OrganizationController {

    private static final Set<String> STATUSES = Set.of("ACTIVE", "INACTIVE", "PARTNER");
    private final OrganizationRepository repository;

    public OrganizationController(OrganizationRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Organization> getAll() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Organization create(@RequestBody Organization body) {
        validate(body);
        body.setId(null);
        body.setName(body.getName().trim());
        return repository.save(body);
    }

    @PutMapping("/{id}")
    public Organization update(@PathVariable Long id, @RequestBody Organization body) {
        Organization existing = repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Organization not found"));

        validate(body);

        existing.setName(body.getName().trim());
        existing.setIndustry(body.getIndustry());
        existing.setEmail(body.getEmail());
        existing.setPhone(body.getPhone());
        existing.setCity(body.getCity());
        existing.setWebsite(body.getWebsite());
        existing.setStatus(body.getStatus());
        existing.setEmployeeCount(body.getEmployeeCount() != null ? body.getEmployeeCount() : 0);

        return repository.save(existing);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Organization not found");
        }
        repository.deleteById(id);
    }

    private void validate(Organization o) {
        if (o.getName() == null || o.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Organization name is required");
        }
        if (o.getStatus() == null || !STATUSES.contains(o.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
    }
}
