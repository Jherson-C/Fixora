package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final RolJwtConverter rolJwtConverter;

    public SecurityConfig(RolJwtConverter rolJwtConverter) {
        this.rolJwtConverter = rolJwtConverter;
    }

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

                // La renovación es pública: se usa cuando el access token ya expiró
                .requestMatchers("/api/auth/refresh").permitAll()

                // Recuperación de contraseña: pública, la usa quien no puede iniciar sesión
                .requestMatchers("/api/auth/recover", "/api/auth/reset-password").permitAll()

                // Documentacion Swagger UI (solo lectura, sin datos)
                .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()

                // Cualquier otra ruta requiere autenticación
                .anyRequest().authenticated()
            )

            // Respuestas JSON para 401 (sin token / token inválido o expirado) y 403
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(RespuestasSeguridad.noAutenticado())
                .accessDeniedHandler(RespuestasSeguridad.accesoDenegado())
            )

            // Spring Security validará los JWT emitidos por Supabase
            // y RolJwtConverter agrega ROLE_ADMIN / ROLE_USER desde la tabla local
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(rolJwtConverter))
                .authenticationEntryPoint(RespuestasSeguridad.noAutenticado())
                .accessDeniedHandler(RespuestasSeguridad.accesoDenegado())
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins:http://localhost:4200}") String allowedOrigins) {

        CorsConfiguration configuration = new CorsConfiguration();

        // Lista de orígenes separados por coma. En desarrollo el default es el
        // Angular de localhost; en produccion se define con la variable
        // APP_CORS_ALLOWED_ORIGINS en el .env o en el entorno del servidor.
        List<String> origenes = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origen -> !origen.isEmpty())
                .toList();

        configuration.setAllowedOrigins(origenes);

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