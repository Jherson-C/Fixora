package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.ComentarioIncidencia;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComentarioIncidenciaRepository extends JpaRepository<ComentarioIncidencia, Long> {
}