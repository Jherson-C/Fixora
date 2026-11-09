package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.MaterialUsado;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaterialUsadoRepository extends JpaRepository<MaterialUsado, Long> {

    @Override
    @EntityGraph(attributePaths = {"mantenimiento", "mantenimiento.tecnico", "mantenimiento.incidencia", "mantenimiento.incidencia.usuario", "mantenimiento.incidencia.infraestructura", "mantenimiento.incidencia.infraestructura.categoria"})
    List<MaterialUsado> findAll();
}
