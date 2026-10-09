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
                        .description("API REST con autenticacion JWT (Supabase). "
                                + "Use el endpoint /api/auth/login para obtener un token "
                                + "y el boton Authorize de Swagger para probar los endpoints protegidos."))
                .components(new Components().addSecuritySchemes("bearerAuth",
                        new SecurityScheme()
                                .name("bearerAuth")
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"));
    }
}
