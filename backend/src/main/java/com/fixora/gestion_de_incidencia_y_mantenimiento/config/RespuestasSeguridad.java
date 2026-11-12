package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

/**
 * Respuestas JSON para los errores 401/403 que Spring Security genera antes de
 * llegar a los controladores (token ausente, expirado o inválido). Usan el mismo
 * formato que GlobalExceptionHandler para que el frontend muestre el mensaje.
 */
public final class RespuestasSeguridad {

    private RespuestasSeguridad() {
    }

    public static AuthenticationEntryPoint noAutenticado() {
        return (request, response, ex) -> {
            boolean traeToken = tieneBearer(request);
            if (traeToken) {
                response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer error=\"invalid_token\"");
            }
            escribir(response, HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized",
                    traeToken
                            ? "El token es inválido o ha expirado. Inicia sesión nuevamente."
                            : "Se requiere autenticación: envía el header Authorization: Bearer <token>.");
        };
    }

    public static AccessDeniedHandler accesoDenegado() {
        return (request, response, ex) -> escribir(response, HttpServletResponse.SC_FORBIDDEN, "Forbidden",
                "No tiene permisos para realizar esta accion");
    }

    private static boolean tieneBearer(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        return header != null && header.regionMatches(true, 0, "Bearer ", 0, 7);
    }

    private static void escribir(HttpServletResponse response, int estado, String error, String mensaje)
            throws IOException {
        response.setStatus(estado);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write("{\"timestamp\":\"" + LocalDateTime.now() + "\",\"status\":" + estado
                + ",\"error\":\"" + error + "\",\"message\":\"" + mensaje.replace("\"", "\\\"") + "\"}");
    }
}
