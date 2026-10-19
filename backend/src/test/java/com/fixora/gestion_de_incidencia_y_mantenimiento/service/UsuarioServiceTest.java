package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private UsuarioService usuarioService;

    @Test
    void actualizarUsuario_conRolInvalido_lanzaExcepcion() {
        Usuario existente = new Usuario("Juan Perez", "juan@x.com");
        existente.setId(1L);
        existente.setRol("USER");

        Usuario nuevo = new Usuario("Juan Perez", "juan@x.com");
        nuevo.setRol("SUPERVISOR");

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(existente));

        assertThatThrownBy(() -> usuarioService.actualizarUsuario(1L, nuevo))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("SUPERVISOR");

        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void actualizarUsuario_conRolValido_loAplica() {
        Usuario existente = new Usuario("Juan Perez", "juan@x.com");
        existente.setId(1L);
        existente.setRol("USER");

        Usuario nuevo = new Usuario("Juan Perez", "juan@x.com");
        nuevo.setRol("TECNICO");

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(existente));
        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Usuario resultado = usuarioService.actualizarUsuario(1L, nuevo);

        assertThat(resultado.getRol()).isEqualTo("TECNICO");
    }

    @Test
    void guardarUsuario_fuerzaRolUserAunqueElBodyDigaAdmin() {
        Usuario nuevo = new Usuario("Nuevo", "nuevo@x.com");
        nuevo.setRol("ADMIN");

        when(usuarioRepository.existsByCorreo("nuevo@x.com")).thenReturn(false);
        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Usuario resultado = usuarioService.guardarUsuario(nuevo);

        assertThat(resultado.getRol()).isEqualTo("USER");
    }
}
