package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.LoginRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RefreshTokenRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RegisterRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.AuthService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioActualService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UsuarioActualService usuarioActualService;

    public AuthController(AuthService authService, UsuarioActualService usuarioActualService) {
        this.authService = authService;
        this.usuarioActualService = usuarioActualService;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(
            @Valid @RequestBody RegisterRequest registerRequest) {

        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(registerRequest));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(
            @Valid @RequestBody LoginRequest loginRequest) {

        return ResponseEntity.ok(authService.login(loginRequest));
    }

    /**
     * Renueva el access token a partir del refresh token. Es público porque
     * se invoca justamente cuando el access token ya expiró.
     */
    @PostMapping("/refresh")
    public ResponseEntity<Map<String, Object>> refresh(
            @Valid @RequestBody RefreshTokenRequest refreshTokenRequest) {

        return ResponseEntity.ok(authService.refreshToken(refreshTokenRequest));
    }

    /**
     * Devuelve el usuario local (incluido su rol) asociado al token actual.
     * Lo consume el frontend para resolver permisos de la interfaz.
     */
    @GetMapping("/me")
    public ResponseEntity<Usuario> usuarioActual(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(usuarioActualService.desdeJwt(jwt));
    }
}
