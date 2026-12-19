package com.nexusone.controller;

import com.nexusone.dto.AuthResponse;
import com.nexusone.dto.LoginRequest;
import com.nexusone.dto.RegisterRequest;
import com.nexusone.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(
                request.name(),
                request.email(),
                request.password()
        );
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(
                request.email(),
                request.password()
        );
    }
}
