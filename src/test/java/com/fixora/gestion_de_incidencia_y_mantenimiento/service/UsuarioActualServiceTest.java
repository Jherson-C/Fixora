package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioActualServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private UsuarioActualService usuarioActualService;

    private Jwt jwtConEmail(String email) {
        return Jwt.withTokenValue("token-de-prueba")
                .header("alg", "none")
                .claim("email", email)
                .subject("sub-test")
                .build();
    }

    private Usuario usuario(Long id, String correo, String rol) {
        Usuario u = new Usuario("Persona " + id, correo);
        u.setId(id);
        u.setRol(rol);
        return u;
    }

    @Test
    void desdeJwt_sinEmailEnElToken_lanzaResourceNotFound() {
        Jwt sinEmail = Jwt.withTokenValue("token").header("alg", "none").subject("sub").build();

        assertThatThrownBy(() -> usuarioActualService.desdeJwt(sinEmail))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void propietarioOAdmin_adminPasa() {
        Usuario admin = usuario(1L, "admin@x.com", "ADMIN");
        when(usuarioRepository.findByCorreo("admin@x.com")).thenReturn(Optional.of(admin));

        assertThat(usuarioActualService.verificarPropietarioOAdmin(jwtConEmail("admin@x.com"), usuario(2L, "x@x.com", "USER")))
                .isEqualTo(admin);
    }

    @Test
    void propietarioOAdmin_duenoPasa() {
        Usuario dueno = usuario(5L, "dueno@x.com", "USER");
        when(usuarioRepository.findByCorreo("dueno@x.com")).thenReturn(Optional.of(dueno));

        assertThat(usuarioActualService.verificarPropietarioOAdmin(jwtConEmail("dueno@x.com"), dueno))
                .isEqualTo(dueno);
    }

    @Test
    void propietarioOAdmin_ajenoDeniega() {
        Usuario actual = usuario(5L, "dueno@x.com", "USER");
        Usuario ajeno = usuario(6L, "otro@x.com", "USER");
        when(usuarioRepository.findByCorreo("dueno@x.com")).thenReturn(Optional.of(actual));

        assertThatThrownBy(() -> usuarioActualService.verificarPropietarioOAdmin(jwtConEmail("dueno@x.com"), ajeno))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void gestorOPropietario_tecnicoGestionaIncidenciasAjenas() {
        Usuario tecnico = usuario(7L, "tec@x.com", "TECNICO");
        Usuario duenoAjeno = usuario(5L, "dueno@x.com", "USER");
        when(usuarioRepository.findByCorreo("tec@x.com")).thenReturn(Optional.of(tecnico));

        assertThat(usuarioActualService.verificarGestorOPropietario(jwtConEmail("tec@x.com"), duenoAjeno))
                .isEqualTo(tecnico);
    }

    @Test
    void gestorOPropietario_userAjenoDeniega() {
        Usuario actual = usuario(9L, "user@x.com", "USER");
        Usuario ajeno = usuario(5L, "dueno@x.com", "USER");
        when(usuarioRepository.findByCorreo("user@x.com")).thenReturn(Optional.of(actual));

        assertThatThrownBy(() -> usuarioActualService.verificarGestorOPropietario(jwtConEmail("user@x.com"), ajeno))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void gestorOPropietario_userDuenoPasa() {
        Usuario dueno = usuario(5L, "dueno@x.com", "USER");
        when(usuarioRepository.findByCorreo("dueno@x.com")).thenReturn(Optional.of(dueno));

        assertThat(usuarioActualService.verificarGestorOPropietario(jwtConEmail("dueno@x.com"), dueno))
                .isEqualTo(dueno);
    }
}
