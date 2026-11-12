package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.ActualizarPerfilRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.LoginRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RecoverPasswordRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RefreshTokenRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RegisterRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.ResetPasswordRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.AuthService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioActualService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "Autenticación", description = "Login, registro y perfil del usuario autenticado (JWT emitido por Supabase)")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UsuarioActualService usuarioActualService;
    private final UsuarioService usuarioService;

    public AuthController(AuthService authService, UsuarioActualService usuarioActualService,
                          UsuarioService usuarioService) {
        this.authService = authService;
        this.usuarioActualService = usuarioActualService;
        this.usuarioService = usuarioService;
    }

    @Operation(summary = "Registrar una cuenta nueva (rol USER)", description = "Público, no requiere token.")
    @SecurityRequirements
    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(
            @Valid @RequestBody RegisterRequest registerRequest) {

        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(registerRequest));
    }

    @Operation(summary = "Iniciar sesión y obtener el JWT", description = "Público, no requiere token.")
    @SecurityRequirements
    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(
            @Valid @RequestBody LoginRequest loginRequest) {

        return ResponseEntity.ok(authService.login(loginRequest));
    }

    /**
     * Renueva el access token a partir del refresh token. Es público porque
     * se invoca justamente cuando el access token ya expiró.
     */
    @Operation(summary = "Renovar el access token con el refresh token",
            description = "Público, no requiere token: se usa cuando el access token ya expiró.")
    @SecurityRequirements
    @PostMapping("/refresh")
    public ResponseEntity<Map<String, Object>> refresh(
            @Valid @RequestBody RefreshTokenRequest refreshTokenRequest) {

        return ResponseEntity.ok(authService.refreshToken(refreshTokenRequest));
    }

    /**
     * Devuelve el usuario local (incluido su rol) asociado al token actual.
     * Lo consume el frontend para resolver permisos de la interfaz.
     */
    @Operation(summary = "Obtener el perfil y rol del usuario autenticado", description = "Requiere un JWT válido.")
    @GetMapping("/me")
    public ResponseEntity<Usuario> usuarioActual(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(usuarioActualService.desdeJwt(jwt));
    }

    @Operation(summary = "Actualizar mi perfil",
            description = "El usuario autenticado cambia su nombre. El correo y el rol no se modifican aquí.")
    @PutMapping("/me")
    public ResponseEntity<Usuario> actualizarPerfil(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ActualizarPerfilRequest datos) {
        Usuario actual = usuarioActualService.desdeJwt(jwt);
        return ResponseEntity.ok(usuarioService.actualizarPerfil(actual, datos.nombre()));
    }

    @Operation(summary = "Enviar el correo de recuperación de contraseña",
            description = "Público, no requiere token. Responde igual exista o no la cuenta.")
    @SecurityRequirements
    @PostMapping("/recover")
    public ResponseEntity<Map<String, String>> recoverPassword(
            @Valid @RequestBody RecoverPasswordRequest recoverPasswordRequest) {

        authService.recoverPassword(recoverPasswordRequest);
        return ResponseEntity.ok(Map.of(
                "message", "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña."));
    }

    @Operation(summary = "Restablecer la contraseña con el token de recuperación",
            description = "Público, no requiere token: el token viene del enlace enviado por correo.")
    @SecurityRequirements
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest resetPasswordRequest) {

        authService.resetPassword(resetPasswordRequest);
        return ResponseEntity.ok(Map.of("message", "Contraseña actualizada correctamente."));
    }

    /**
     * Cierra la sesión en el cliente. Como los JWT de Supabase son stateless,
     * el backend no puede revocarlos: solo confirma la operación para que el
     * frontend elimine los tokens locales.
     */
    @Operation(summary = "Confirmar el cierre de sesión", description = "Requiere un JWT válido.")
    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout() {
        return ResponseEntity.ok(Map.of("message", "Sesión cerrada correctamente."));
    }
}
