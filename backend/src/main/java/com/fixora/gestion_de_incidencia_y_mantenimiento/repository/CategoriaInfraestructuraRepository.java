package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaInfraestructuraRepository extends JpaRepository<CategoriaInfraestructura, Long> {

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
}
