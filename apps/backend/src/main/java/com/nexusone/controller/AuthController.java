package com.nexusone.controller;

import com.nexusone.dto.AuthResponse;
import com.nexusone.dto.LoginRequest;
import com.nexusone.dto.RegisterRequest;
import com.nexusone.service.AuthService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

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
        return authService.register(request.name(), request.email(), request.password());
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request.email(), request.password());
    }

    @PutMapping("/profile")
    public AuthResponse updateProfile(Authentication auth, @RequestBody Map<String, String> body) {
        return authService.updateProfile(auth.getName(), body.get("name"));
    }

    @PutMapping("/password")
    public Map<String, String> changePassword(Authentication auth, @RequestBody Map<String, String> body) {
        authService.changePassword(auth.getName(), body.get("currentPassword"), body.get("newPassword"));
        return Map.of("message", "Password updated successfully");
    }
}
