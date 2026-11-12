package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI apiFixora() {
        return new OpenAPI()
                .info(new Info()
                        .title("FIXORA - API de Gestion de Incidencias y Mantenimiento")
                        .version("1.0.0")
                        .description("API REST con autenticacion JWT (Supabase).\n\n"
                                + "1. Llame a POST /api/auth/login para obtener un access_token.\n"
                                + "2. Pulse Authorize e ingrese el token (sin el prefijo Bearer).\n\n"
                                + "Errores con cuerpo JSON { timestamp, status, error, message | details }: "
                                + "400 validacion, 401 token ausente/invalido/expirado, 403 rol insuficiente, "
                                + "404 no encontrado, 409 conflicto (duplicado o registro en uso), "
                                + "422 regla de negocio.\n\n"
                                + "Roles: USER (reporta), TECNICO (gestiona estados y mantenimientos), ADMIN (control total)."))
                .components(new Components().addSecuritySchemes("bearerAuth",
                        new SecurityScheme()
                                .name("bearerAuth")
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"));
    }
}
