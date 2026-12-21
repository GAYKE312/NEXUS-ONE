package com.nexusone.controller;

import com.nexusone.entity.FinanceEntry;
import com.nexusone.repository.FinanceEntryRepository;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/finance")
public class FinanceController {

    private static final Set<String> TYPES = Set.of("INCOME", "EXPENSE");

    private final FinanceEntryRepository repository;

    public FinanceController(FinanceEntryRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<FinanceEntry> getAll() {
        return repository.findAll(
                Sort.by(Sort.Order.desc("entryDate"), Sort.Order.desc("id")));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FinanceEntry create(@RequestBody FinanceEntry body) {
        validate(body);
        body.setId(null);
        return repository.save(body);
    }

    @PutMapping("/{id}")
    public FinanceEntry update(@PathVariable Long id, @RequestBody FinanceEntry body) {
        FinanceEntry existing = repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Entry not found"));

        validate(body);

        existing.setType(body.getType());
        existing.setCategory(body.getCategory().trim());
        existing.setAmount(body.getAmount());
        existing.setEntryDate(body.getEntryDate());
        existing.setDescription(body.getDescription());

        return repository.save(existing);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Entry not found");
        }
        repository.deleteById(id);
    }

    private void validate(FinanceEntry e) {
        if (e.getType() == null || !TYPES.contains(e.getType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type must be INCOME or EXPENSE");
        }
        if (e.getCategory() == null || e.getCategory().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category is required");
        }
        if (e.getAmount() == null || e.getAmount().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount must be greater than 0");
        }
        if (e.getEntryDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Date is required");
        }
        if (e.getDescription() != null && e.getDescription().length() > 300) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description is too long");
        }
    }
}