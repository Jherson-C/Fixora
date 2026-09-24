package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.ComentarioIncidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.ComentarioIncidenciaRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ComentarioIncidenciaService {

    private final ComentarioIncidenciaRepository comentarioRepository;

    public ComentarioIncidenciaService(ComentarioIncidenciaRepository comentarioRepository) {
        this.comentarioRepository = comentarioRepository;
    }

    public List<ComentarioIncidencia> listarComentarios() {
        return comentarioRepository.findAll();
    }

    public ComentarioIncidencia buscarComentarioPorId(Long id) {
        return comentarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Comentario no encontrado con ID: " + id));
    }

    public ComentarioIncidencia guardarComentario(ComentarioIncidencia comentario) {
        return comentarioRepository.save(comentario);
    }

    public ComentarioIncidencia actualizarComentario(Long id, ComentarioIncidencia comentario) {
        ComentarioIncidencia comentarioExistente = comentarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Comentario no encontrado con ID: " + id));

        comentarioExistente.setIncidencia(comentario.getIncidencia());
        comentarioExistente.setAutor(comentario.getAutor());
        comentarioExistente.setContenidoTexto(comentario.getContenidoTexto());
        comentarioExistente.setFechaCreacion(comentario.getFechaCreacion());

        return comentarioRepository.save(comentarioExistente);
    }

    public void eliminarComentario(Long id) {
        if (!comentarioRepository.existsById(id)) {
            throw new ResourceNotFoundException("Comentario no encontrado con ID: " + id);
        }
        comentarioRepository.deleteById(id);
    }
}