package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.config.Customizer;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable()) // Deshabilitar CSRF porque usamos API REST sin sesiones de navegador
            .authorizeHttpRequests(auth -> auth
                // Rutas públicas (Si tuvieras alguna que no requiere token, se pone aquí)
                // .requestMatchers("/api/ruta-publica").permitAll()
                
                // Todas las demás rutas requerirán que el usuario envíe un Token JWT válido
                .anyRequest().authenticated()
            )
            // Configurar Spring Security para que funcione como servidor de recursos esperando un JWT de Supabase
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));

        return http.build();
    }
}

