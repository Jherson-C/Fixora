package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.IncidenciaRepository;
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
        return incidenciaRepository.findById(id).orElse(null);
    }

    public Incidencia guardarIncidencia(Incidencia incidencia) {
        return incidenciaRepository.save(incidencia);
    }

    public Incidencia actualizarIncidencia(Long id, Incidencia incidencia) {

        Incidencia incidenciaExistente =
                incidenciaRepository.findById(id).orElse(null);

        if (incidenciaExistente == null) {
            return null;
        }

        incidenciaExistente.setTitulo(incidencia.getTitulo());
        incidenciaExistente.setDescripcion(incidencia.getDescripcion());
        incidenciaExistente.setEstado(incidencia.getEstado());
        incidenciaExistente.setUsuario(incidencia.getUsuario());
        incidenciaExistente.setInfraestructura(incidencia.getInfraestructura());

        return incidenciaRepository.save(incidenciaExistente);
    }

    public void eliminarIncidencia(Long id) {
        incidenciaRepository.deleteById(id);
    }
}
