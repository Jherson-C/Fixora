package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.ComentarioIncidencia;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComentarioIncidenciaRepository extends JpaRepository<ComentarioIncidencia, Long> {

    @Override
    @EntityGraph(attributePaths = {"autor", "incidencia", "incidencia.usuario", "incidencia.infraestructura", "incidencia.infraestructura.categoria"})
    List<ComentarioIncidencia> findAll();
}
