package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.CategoriaInfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoriaInfraestructuraService {

    private final CategoriaInfraestructuraRepository categoriaRepository;

    public CategoriaInfraestructuraService(CategoriaInfraestructuraRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    public List<CategoriaInfraestructura> listarCategorias() {
        return categoriaRepository.findAll();
    }

    public CategoriaInfraestructura buscarCategoriaPorId(Long id) {
        return categoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría de infraestructura no encontrada con ID: " + id));
    }

    public CategoriaInfraestructura guardarCategoria(CategoriaInfraestructura categoria) {
        return categoriaRepository.save(categoria);
    }

    public CategoriaInfraestructura actualizarCategoria(Long id, CategoriaInfraestructura categoriaDetalles) {
        CategoriaInfraestructura categoriaExistente = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría de infraestructura no encontrada con ID: " + id));

        // Actualizamos solo los campos permitidos
        categoriaExistente.setNombre(categoriaDetalles.getNombre());
        categoriaExistente.setDescripcion(categoriaDetalles.getDescripcion());
        categoriaExistente.setEstadoActivo(categoriaDetalles.getEstadoActivo());

        return categoriaRepository.save(categoriaExistente);
    }

    public void eliminarCategoria(Long id) {
        if (!categoriaRepository.existsById(id)) {
            throw new ResourceNotFoundException("Categoría de infraestructura no encontrada con ID: " + id);
        }
        categoriaRepository.deleteById(id);
    }
}