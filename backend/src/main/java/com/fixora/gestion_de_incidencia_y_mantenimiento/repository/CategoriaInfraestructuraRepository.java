package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaInfraestructuraRepository extends JpaRepository<CategoriaInfraestructura, Long> {
    
    // Spring Data JPA provee automáticamente todos los métodos CRUD básicos.
    // Si más adelante necesitas buscar por nombre, podrías agregar algo como:
    // Optional<CategoriaInfraestructura> findByNombre(String nombre);
}