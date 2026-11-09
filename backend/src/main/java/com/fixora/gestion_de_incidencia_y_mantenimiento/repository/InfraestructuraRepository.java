package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InfraestructuraRepository extends JpaRepository<Infraestructura, Long> {

    @Override
    @EntityGraph(attributePaths = {"categoria"})
    List<Infraestructura> findAll();

    long countByCategoriaId(Long categoriaId);
}
