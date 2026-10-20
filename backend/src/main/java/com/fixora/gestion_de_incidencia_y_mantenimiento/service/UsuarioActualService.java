package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.UsuarioRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

@Service
public class UsuarioActualService {

    private final UsuarioRepository usuarioRepository;

    public UsuarioActualService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public Usuario desdeJwt(Jwt jwt) {
        String email = jwt.getClaimAsString("email");

        if (email == null || email.isBlank()) {
            throw new ResourceNotFoundException("El token no contiene un correo electronico");
        }

        return usuarioRepository.findByCorreo(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Usuario no encontrado en la tabla local para el correo del token: " + email));
    }

    public Usuario verificarPropietarioOAdmin(Jwt jwt, Usuario propietario) {
        Usuario actual = desdeJwt(jwt);

        if ("ADMIN".equals(actual.getRol())) {
            return actual;
        }

        if (propietario != null && propietario.getId() != null
                && propietario.getId().equals(actual.getId())) {
            return actual;
        }

        throw new AccessDeniedException("Solo el propietario o un administrador puede modificar este recurso");
    }

    public Usuario verificarGestorOPropietario(Jwt jwt, Usuario propietario) {
        Usuario actual = desdeJwt(jwt);
        String rol = actual.getRol();

        if ("ADMIN".equals(rol) || "TECNICO".equals(rol)) {
            return actual;
        }

        if (propietario != null && propietario.getId() != null
                && propietario.getId().equals(actual.getId())) {
            return actual;
        }

        throw new AccessDeniedException("Solo el propietario, un tecnico o un administrador puede modificar este recurso");
    }
}
