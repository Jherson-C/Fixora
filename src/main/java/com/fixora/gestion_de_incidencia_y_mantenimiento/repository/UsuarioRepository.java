package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    boolean existsByCorreo(String correo);
}
