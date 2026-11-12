package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.LoginRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RecoverPasswordRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RefreshTokenRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RegisterRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.ResetPasswordRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.AuthRegistrationException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.CredencialesInvalidasException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.PasswordRecoveryException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceConflictException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.Map;

@Service
public class AuthService {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final RestClient restClient;
    private final String supabaseApiKey;
    private final String passwordRecoveryUrl;
    private final UsuarioService usuarioService;

    public AuthService(
            @Value("${supabase.auth.url}") String supabaseAuthUrl,
            @Value("${supabase.auth.api-key}") String supabaseApiKey,
            @Value("${app.password-recovery-url:http://localhost:4200/restablecer}") String passwordRecoveryUrl,
            UsuarioService usuarioService) {

        this.restClient = RestClient.builder()
                .baseUrl(supabaseAuthUrl)
                .build();

        this.supabaseApiKey = supabaseApiKey;
        this.passwordRecoveryUrl = passwordRecoveryUrl;
        this.usuarioService = usuarioService;
    }

    public Map<String, Object> login(LoginRequest loginRequest) {

        try {
            return restClient.post()
                    .uri("/auth/v1/token?grant_type=password")
                    .header("apikey", supabaseApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "email", loginRequest.getEmail(),
                            "password", loginRequest.getPassword()
                    ))
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        } catch (RestClientResponseException ex) {
            throw new CredencialesInvalidasException("Correo o contrasena incorrectos");
        }
    }

    /**
     * Renueva el access token usando el refresh token emitido por Supabase.
     * Supabase rota el refresh token en cada renovación, por lo que la
     * respuesta incluye ambos tokens y el frontend debe guardarlos de nuevo.
     */
    public Map<String, Object> refreshToken(RefreshTokenRequest request) {

        try {
            return restClient.post()
                    .uri("/auth/v1/token?grant_type=refresh_token")
                    .header("apikey", supabaseApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("refresh_token", request.getRefreshToken()))
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        } catch (RestClientResponseException ex) {
            throw new CredencialesInvalidasException("La sesión expiró. Inicia sesión nuevamente.");
        }
    }

    /**
     * Pide a Supabase que envíe el correo de recuperación. Supabase genera un
     * enlace que redirige a {@code app.password-recovery-url} con el access
     * token de recuperación en el fragmento de la URL (#access_token=...).
     *
     * <p>Los errores 4xx se silencian a propósito: si el correo no existe no se
     * debe revelar esa información (protección contra enumeración de cuentas).
     */
    public void recoverPassword(RecoverPasswordRequest request) {

        try {
            restClient.post()
                    .uri("/auth/v1/recover")
                    .header("apikey", supabaseApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "email", request.getEmail(),
                            "redirect_to", passwordRecoveryUrl
                    ))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().is4xxClientError()) {
                return;
            }
            throw new PasswordRecoveryException(
                    "No se pudo enviar el correo de recuperación. Intenta de nuevo más tarde.");
        } catch (RestClientException ex) {
            throw new PasswordRecoveryException(
                    "No se pudo enviar el correo de recuperación. Intenta de nuevo más tarde.");
        }
    }

    /**
     * Cambia la contraseña usando el access token de recuperación emitido por
     * Supabase. El token llega al frontend en el fragmento de la URL y caduca
     * rápidamente, por lo que debe enviarse tal cual a este endpoint.
     */
    public void resetPassword(ResetPasswordRequest request) {

        try {
            restClient.put()
                    .uri("/auth/v1/user")
                    .header("apikey", supabaseApiKey)
                    .header("Authorization", "Bearer " + request.getAccessToken())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("password", request.getPassword()))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException ex) {
            throw new IllegalArgumentException(
                    "El enlace de recuperación expiró o no es válido. Solicita uno nuevo.");
        } catch (RestClientException ex) {
            throw new PasswordRecoveryException(
                    "No se pudo actualizar la contraseña. Intenta de nuevo más tarde.");
        }
    }

    public Map<String, Object> register(RegisterRequest registerRequest) {

        if (usuarioService.correoExiste(registerRequest.getEmail())) {
            throw new ResourceConflictException(
                    "Conflicto: El correo ya se encuentra registrado (" + registerRequest.getEmail() + ")");
        }

        Map<String, Object> respuestaSupabase;

        try {
            respuestaSupabase = restClient.post()
                    .uri("/auth/v1/signup")
                    .header("apikey", supabaseApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "email", registerRequest.getEmail(),
                            "password", registerRequest.getPassword(),
                            "data", Map.of("nombre", registerRequest.getNombre())
                    ))
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

        } catch (RestClientResponseException ex) {
            throw new AuthRegistrationException(extraerMensajeDeError(ex.getResponseBodyAsString()));
        }

        Usuario usuario = new Usuario(registerRequest.getNombre(), registerRequest.getEmail());
        usuario.setRol("USER");
        usuarioService.guardarUsuario(usuario);

        return respuestaSupabase;
    }

    private String extraerMensajeDeError(String body) {
        if (body == null || body.isBlank()) {
            return "No se pudo registrar el usuario";
        }

        try {
            Map<String, Object> error = OBJECT_MAPPER.readValue(body, new TypeReference<Map<String, Object>>() {});
            Object mensaje = error.get("msg");
            if (mensaje == null) mensaje = error.get("error_description");
            if (mensaje == null) mensaje = error.get("message");
            if (mensaje != null) return mensaje.toString();
        } catch (Exception ignored) {
        }

        return body;
    }
}
