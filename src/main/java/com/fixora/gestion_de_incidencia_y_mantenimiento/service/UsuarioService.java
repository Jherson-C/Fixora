package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.UsuarioRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceConflictException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;

    public UsuarioService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public List<Usuario> listarUsuarios() {
        return usuarioRepository.findAll();
    }

    public Usuario buscarUsuarioPorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + id));
    }

    public Usuario guardarUsuario(Usuario usuario) {
        if (usuarioRepository.existsByCorreo(usuario.getCorreo())) {
            throw new ResourceConflictException("Conflicto: El correo ya se encuentra registrado (" + usuario.getCorreo() + ")");
        }
        usuario.setRol("USER");
        return usuarioRepository.save(usuario);
    }

    public boolean correoExiste(String correo) {
        return usuarioRepository.existsByCorreo(correo);
    }

    public Usuario actualizarUsuario(Long id, Usuario usuario) {
        Usuario usuarioExistente = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + id));

        if (!usuarioExistente.getCorreo().equals(usuario.getCorreo()) && usuarioRepository.existsByCorreo(usuario.getCorreo())) {
            throw new ResourceConflictException("Conflicto: El correo ya se encuentra registrado en otro usuario (" + usuario.getCorreo() + ")");
        }

        List<String> rolesValidos = List.of("USER", "TECNICO", "ADMIN");
        if (!rolesValidos.contains(usuario.getRol())) {
            throw new IllegalArgumentException("Rol invalido (" + usuario.getRol() + "). Roles permitidos: USER, TECNICO, ADMIN");
        }

        usuarioExistente.setNombre(usuario.getNombre());
        usuarioExistente.setCorreo(usuario.getCorreo());
        usuarioExistente.setRol(usuario.getRol());

        return usuarioRepository.save(usuarioExistente);
    }

    public void eliminarUsuario(Long id) {
        if (!usuarioRepository.existsById(id)) {
            throw new ResourceNotFoundException("Usuario no encontrado con ID: " + id);
        }
        usuarioRepository.deleteById(id);
    }
}
