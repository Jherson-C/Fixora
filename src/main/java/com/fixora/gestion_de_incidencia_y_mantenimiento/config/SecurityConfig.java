package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
            // API REST con JWT: no utilizamos sesiones ni CSRF tradicional
            .csrf(csrf -> csrf.disable())

            // Habilitamos CORS
            .cors(Customizer.withDefaults())

            // La API será stateless: cada petición debe llevar su JWT
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            // Reglas de acceso
            .authorizeHttpRequests(auth -> auth

                // El login es público porque precisamente obtiene el JWT
                .requestMatchers("/api/auth/login").permitAll()

                // El registro es público: crea la cuenta en Supabase y en la tabla local
                .requestMatchers("/api/auth/register").permitAll()

                // Cualquier otra ruta requiere autenticación
                .anyRequest().authenticated()
            )

            // Spring Security validará los JWT emitidos por Supabase
            .oauth2ResourceServer(oauth2 ->
                oauth2.jwt(Customizer.withDefaults())
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        // Angular
        configuration.setAllowedOrigins(
            Arrays.asList("http://localhost:4200")
        );

        // Métodos permitidos
        configuration.setAllowedMethods(
            Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS")
        );

        // Headers permitidos
        configuration.setAllowedHeaders(
            Arrays.asList("Authorization", "Content-Type")
        );

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}