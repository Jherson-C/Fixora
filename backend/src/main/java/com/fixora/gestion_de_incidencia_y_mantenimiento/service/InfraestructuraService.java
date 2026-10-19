package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.InfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.CategoriaInfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class InfraestructuraService {

    private final InfraestructuraRepository infraestructuraRepository;
    private final CategoriaInfraestructuraRepository categoriaRepository;

    public InfraestructuraService(InfraestructuraRepository infraestructuraRepository, 
                                  CategoriaInfraestructuraRepository categoriaRepository) {
        this.infraestructuraRepository = infraestructuraRepository;
        this.categoriaRepository = categoriaRepository;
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

        // Asignamos la categoría completa y limpia
        infraestructura.setCategoria(categoriaReal);

        return infraestructuraRepository.save(infraestructura);
    }

    public Infraestructura actualizarInfraestructura(Long id, Infraestructura infraestructura) {
        Infraestructura infraestructuraExistente = infraestructuraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Infraestructura no encontrada con ID: " + id));

        infraestructuraExistente.setNombre(infraestructura.getNombre());
        infraestructuraExistente.setUbicacion(infraestructura.getUbicacion());
        infraestructuraExistente.setDescripcion(infraestructura.getDescripcion());
        infraestructuraExistente.setEstado(infraestructura.getEstado());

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
        infraestructuraRepository.deleteById(id);
    }
}