package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.IncidenciaRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class IncidenciaService {

    private final IncidenciaRepository incidenciaRepository;

    public IncidenciaService(IncidenciaRepository incidenciaRepository) {
        this.incidenciaRepository = incidenciaRepository;
    }

    public List<Incidencia> listarIncidencias() {
        return incidenciaRepository.findAll();
    }

    public Incidencia buscarIncidenciaPorId(Long id) {
        return incidenciaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Incidencia no encontrada con ID: " + id));
    }

    public Incidencia guardarIncidencia(Incidencia incidencia) {
        // Red de seguridad: el controlador siempre lo asigna desde el JWT.
        if (incidencia.getUsuario() == null) {
            throw new IllegalArgumentException("El usuario es obligatorio");
        }
        return incidenciaRepository.save(incidencia);
    }

    public Incidencia actualizarIncidencia(Long id, Incidencia incidencia) {

        Incidencia incidenciaExistente =
                incidenciaRepository.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Incidencia no encontrada con ID: " + id));

        incidenciaExistente.setTitulo(incidencia.getTitulo());
        incidenciaExistente.setDescripcion(incidencia.getDescripcion());
        incidenciaExistente.setEstado(incidencia.getEstado());
        incidenciaExistente.setInfraestructura(incidencia.getInfraestructura());

        return incidenciaRepository.save(incidenciaExistente);
    }

    public void eliminarIncidencia(Long id) {
        if (!incidenciaRepository.existsById(id)) {
            throw new ResourceNotFoundException("Incidencia no encontrada con ID: " + id);
        }
        incidenciaRepository.deleteById(id);
    }
}
