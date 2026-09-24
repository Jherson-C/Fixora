package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.dto.LoginRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Service
public class AuthService {

    private final RestClient restClient;
    private final String supabaseApiKey;

    public AuthService(
            @Value("${supabase.auth.url}") String supabaseAuthUrl,
            @Value("${supabase.auth.api-key}") String supabaseApiKey) {

        this.restClient = RestClient.builder()
                .baseUrl(supabaseAuthUrl)
                .build();

        this.supabaseApiKey = supabaseApiKey;
    }

    public Map<String, Object> login(LoginRequest loginRequest) {

        return restClient.post()
                .uri("/auth/v1/token?grant_type=password")
                .header("apikey", supabaseApiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "email", loginRequest.getEmail(),
                        "password", loginRequest.getPassword()
                ))
                .retrieve()
                .body(Map.class);
    }
}