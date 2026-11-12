package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.LoginRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RefreshTokenRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.RegisterRequest;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.AuthRegistrationException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.CredencialesInvalidasException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceConflictException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.Map;

@Service
public class AuthService {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final RestClient restClient;
    private final String supabaseApiKey;
    private final UsuarioService usuarioService;

    public AuthService(
            @Value("${supabase.auth.url}") String supabaseAuthUrl,
            @Value("${supabase.auth.api-key}") String supabaseApiKey,
            UsuarioService usuarioService) {

        this.restClient = RestClient.builder()
                .baseUrl(supabaseAuthUrl)
                .build();

        this.supabaseApiKey = supabaseApiKey;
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
