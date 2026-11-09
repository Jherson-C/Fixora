package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.HistorialEstado;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistorialEstadoRepository extends JpaRepository<HistorialEstado, Long> {

    @Override
    @EntityGraph(attributePaths = {"usuarioQueCambio", "incidencia", "incidencia.usuario", "incidencia.infraestructura", "incidencia.infraestructura.categoria"})
    List<HistorialEstado> findAll();
}
