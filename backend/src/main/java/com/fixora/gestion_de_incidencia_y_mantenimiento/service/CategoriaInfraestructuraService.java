package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceConflictException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.CategoriaInfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.InfraestructuraRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoriaInfraestructuraService {

    private final CategoriaInfraestructuraRepository categoriaRepository;
    private final InfraestructuraRepository infraestructuraRepository;

    public CategoriaInfraestructuraService(CategoriaInfraestructuraRepository categoriaRepository,
                                           InfraestructuraRepository infraestructuraRepository) {
        this.categoriaRepository = categoriaRepository;
        this.infraestructuraRepository = infraestructuraRepository;
    }

    public List<CategoriaInfraestructura> listarCategorias() {
        return categoriaRepository.findAll();
    }

    public CategoriaInfraestructura buscarCategoriaPorId(Long id) {
        return categoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría de infraestructura no encontrada con ID: " + id));
    }

    public CategoriaInfraestructura guardarCategoria(CategoriaInfraestructura categoria) {
        categoria.setNombre(categoria.getNombre().trim());
        if (categoriaRepository.existsByNombreIgnoreCase(categoria.getNombre())) {
            throw new ResourceConflictException("Ya existe una categoría llamada '" + categoria.getNombre() + "'");
        }
        return categoriaRepository.save(categoria);
    }

    public CategoriaInfraestructura actualizarCategoria(Long id, CategoriaInfraestructura categoriaDetalles) {
        CategoriaInfraestructura categoriaExistente = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría de infraestructura no encontrada con ID: " + id));

        String nombre = categoriaDetalles.getNombre().trim();
        if (categoriaRepository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new ResourceConflictException("Ya existe otra categoría llamada '" + nombre + "'");
        }

        categoriaExistente.setNombre(nombre);
        categoriaExistente.setDescripcion(categoriaDetalles.getDescripcion());
        categoriaExistente.setEstadoActivo(categoriaDetalles.getEstadoActivo());

        return categoriaRepository.save(categoriaExistente);
    }

    /**
     * Regla: una categoría con activos no se elimina (borraría en cascada los
     * activos y sus incidencias). En su lugar se debe desactivar.
     */
    public void eliminarCategoria(Long id) {
        if (!categoriaRepository.existsById(id)) {
            throw new ResourceNotFoundException("Categoría de infraestructura no encontrada con ID: " + id);
        }
        long activos = infraestructuraRepository.countByCategoriaId(id);
        if (activos > 0) {
            throw new ResourceConflictException("La categoría tiene " + activos
                    + " activo(s) asignado(s). Desactívala en lugar de eliminarla.");
        }
        categoriaRepository.deleteById(id);
    }
}
