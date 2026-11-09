package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.InfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.CategoriaInfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ReglaNegocioException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceConflictException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.IncidenciaRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.util.Estados;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class InfraestructuraService {

    private final InfraestructuraRepository infraestructuraRepository;
    private final CategoriaInfraestructuraRepository categoriaRepository;
    private final IncidenciaRepository incidenciaRepository;

    public InfraestructuraService(InfraestructuraRepository infraestructuraRepository,
                                  CategoriaInfraestructuraRepository categoriaRepository,
                                  IncidenciaRepository incidenciaRepository) {
        this.infraestructuraRepository = infraestructuraRepository;
        this.categoriaRepository = categoriaRepository;
        this.incidenciaRepository = incidenciaRepository;
    }

    public List<Infraestructura> listarInfraestructuras() {
        return infraestructuraRepository.findAll();
    }

    public Infraestructura buscarInfraestructuraPorId(Long id) {
        return infraestructuraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Infraestructura no encontrada con ID: " + id));
    }

    public Infraestructura guardarInfraestructura(Infraestructura infraestructura) {
        // Validamos que venga la categoría y su ID
        if (infraestructura.getCategoria() == null || infraestructura.getCategoria().getId() == null) {
            throw new ResourceNotFoundException("La categoría es obligatoria para la infraestructura");
        }
        
        Long categoriaId = infraestructura.getCategoria().getId();
        
        // Buscamos la categoría real en la BD para traer todos sus datos completos
        CategoriaInfraestructura categoriaReal = categoriaRepository.findById(categoriaId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada con ID: " + categoriaId));

        // Regla: solo las categorías activas admiten activos nuevos.
        if (!Boolean.TRUE.equals(categoriaReal.getEstadoActivo())) {
            throw new ReglaNegocioException("La categoría '" + categoriaReal.getNombre()
                    + "' está inactiva; no admite activos nuevos.");
        }

        // Asignamos la categoría completa y limpia
        infraestructura.setCategoria(categoriaReal);
        infraestructura.setEstado(Estados.validar(infraestructura.getEstado(), Estados.INFRAESTRUCTURA, "infraestructura"));

        return infraestructuraRepository.save(infraestructura);
    }

    public Infraestructura actualizarInfraestructura(Long id, Infraestructura infraestructura) {
        Infraestructura infraestructuraExistente = infraestructuraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Infraestructura no encontrada con ID: " + id));

        infraestructuraExistente.setNombre(infraestructura.getNombre());
        infraestructuraExistente.setUbicacion(infraestructura.getUbicacion());
        infraestructuraExistente.setDescripcion(infraestructura.getDescripcion());
        String nuevoEstado = Estados.normalizar(infraestructura.getEstado());
        if (!nuevoEstado.equals(Estados.normalizar(infraestructuraExistente.getEstado()))) {
            nuevoEstado = Estados.validar(nuevoEstado, Estados.INFRAESTRUCTURA, "infraestructura");
        }
        infraestructuraExistente.setEstado(nuevoEstado);

        // Actualizamos la categoría de forma segura también si viene en el JSON
        if (infraestructura.getCategoria() != null && infraestructura.getCategoria().getId() != null) {
            Long categoriaId = infraestructura.getCategoria().getId();
            CategoriaInfraestructura categoriaReal = categoriaRepository.findById(categoriaId)
                    .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada con ID: " + categoriaId));
            infraestructuraExistente.setCategoria(categoriaReal);
        }

        return infraestructuraRepository.save(infraestructuraExistente);
    }

    public void eliminarInfraestructura(Long id) {
        if (!infraestructuraRepository.existsById(id)) {
            throw new ResourceNotFoundException("Infraestructura no encontrada con ID: " + id);
        }
        // Regla: no se elimina un activo con incidencias abiertas (se perderían en cascada).
        long abiertas = incidenciaRepository.countByInfraestructuraIdAndEstadoNotIn(id, Estados.INCIDENCIA_CERRADOS);
        if (abiertas > 0) {
            throw new ResourceConflictException("El activo tiene " + abiertas
                    + " incidencia(s) abierta(s). Resuélvelas antes de eliminarlo.");
        }
        infraestructuraRepository.deleteById(id);
    }
}