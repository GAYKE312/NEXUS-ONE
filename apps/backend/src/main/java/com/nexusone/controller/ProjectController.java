package com.nexusone.controller;

import com.nexusone.entity.Project;
import com.nexusone.repository.ProjectRepository;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private static final Set<String> STATUSES =
            Set.of("PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED");

    private final ProjectRepository repository;

    public ProjectController(ProjectRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Project> getAll() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Project create(@RequestBody Project body) {
        validate(body);
        body.setId(null);
        return repository.save(body);
    }

    @PutMapping("/{id}")
    public Project update(@PathVariable Long id, @RequestBody Project body) {
        Project existing = repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        validate(body);

        existing.setName(body.getName().trim());
        existing.setClient(body.getClient());
        existing.setStatus(body.getStatus());
        existing.setBudget(body.getBudget());
        existing.setDeadline(body.getDeadline());
        existing.setProgress(body.getProgress());

        return repository.save(existing);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found");
        }
        repository.deleteById(id);
    }

    private void validate(Project p) {
        if (p.getName() == null || p.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project name is required");
        }
        if (p.getStatus() == null || !STATUSES.contains(p.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        if (p.getProgress() == null || p.getProgress() < 0 || p.getProgress() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Progress must be 0 to 100");
        }
        if (p.getBudget() != null && p.getBudget().signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Budget cannot be negative");
        }
    }
}