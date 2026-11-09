package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Collection;
import java.util.List;

public interface IncidenciaRepository extends JpaRepository<Incidencia, Long>, JpaSpecificationExecutor<Incidencia> {

    @Override
    @EntityGraph(attributePaths = {"usuario", "infraestructura", "infraestructura.categoria"})
    List<Incidencia> findAll();

    @Override
    @EntityGraph(attributePaths = {"usuario", "infraestructura", "infraestructura.categoria"})
    Page<Incidencia> findAll(Specification<Incidencia> spec, Pageable pageable);

    /** Incidencias de un activo cuyo estado NO está en la lista (p. ej. las abiertas). */
    long countByInfraestructuraIdAndEstadoNotIn(Long infraestructuraId, Collection<String> estados);
}
