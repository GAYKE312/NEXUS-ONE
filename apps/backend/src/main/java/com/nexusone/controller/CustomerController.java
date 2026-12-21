package com.nexusone.controller;

import com.nexusone.entity.Customer;
import com.nexusone.repository.CustomerRepository;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private static final Set<String> STATUSES =
            Set.of("LEAD", "CONTACTED", "QUALIFIED", "WON", "LOST");

    private final CustomerRepository repository;

    public CustomerController(CustomerRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Customer> getAll() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Customer create(@RequestBody Customer body) {
        validate(body);
        body.setId(null);
        return repository.save(body);
    }

    @PutMapping("/{id}")
    public Customer update(@PathVariable Long id, @RequestBody Customer body) {
        Customer existing = repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));

        validate(body);

        existing.setName(body.getName().trim());
        existing.setCompany(body.getCompany());
        existing.setEmail(body.getEmail());
        existing.setPhone(body.getPhone());
        existing.setStatus(body.getStatus());
        existing.setDealValue(body.getDealValue());
        existing.setNotes(body.getNotes());

        return repository.save(existing);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found");
        }
        repository.deleteById(id);
    }

    private void validate(Customer c) {
        if (c.getName() == null || c.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name is required");
        }
        if (c.getStatus() == null || !STATUSES.contains(c.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        if (c.getEmail() != null && !c.getEmail().isBlank() && !c.getEmail().contains("@")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid email");
        }
        if (c.getDealValue() != null && c.getDealValue().signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deal value cannot be negative");
        }
        if (c.getNotes() != null && c.getNotes().length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Notes are too long");
        }
    }
}