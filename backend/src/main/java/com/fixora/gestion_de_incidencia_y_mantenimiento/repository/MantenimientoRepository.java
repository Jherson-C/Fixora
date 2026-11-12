package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface MantenimientoRepository extends JpaRepository<Mantenimiento, Long> {

    @Override
    @EntityGraph(attributePaths = {"tecnico", "incidencia", "incidencia.usuario", "incidencia.infraestructura", "incidencia.infraestructura.categoria"})
    List<Mantenimiento> findAll();

    long countByTecnicoIdAndEstadoIn(Long tecnicoId, Collection<String> estados);

    // 👉 Agrega esta línea para poder consultar los mantenimientos de una incidencia:
    List<Mantenimiento> findByIncidenciaId(Long incidenciaId);
}
