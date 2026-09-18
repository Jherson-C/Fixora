package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.config.Customizer;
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
            .csrf(csrf -> csrf.disable()) // Deshabilitar CSRF porque usamos API REST sin sesiones de navegador
            .cors(Customizer.withDefaults()) // 1. Habilitamos CORS para que use nuestra configuración de abajo
            .csrf(csrf -> csrf.disable())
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

    // 2. Definimos las reglas de quién puede entrar
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        
        // Le damos permiso exclusivo al puerto de Angular (4200)
        configuration.setAllowedOrigins(Arrays.asList("http://localhost:4200"));
        
        // Le decimos qué operaciones puede hacer (GET, POST, etc.)
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        
        // Le permitimos enviar el token de seguridad y datos JSON
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type"));
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration); // Aplica para todas las rutas (/api/**)
        
        return source;
    }
}

