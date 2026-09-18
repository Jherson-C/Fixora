package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.InfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class InfraestructuraService {

    private final InfraestructuraRepository infraestructuraRepository;

    public InfraestructuraService(InfraestructuraRepository infraestructuraRepository) {
        this.infraestructuraRepository = infraestructuraRepository;
    }

    public List<Infraestructura> listarInfraestructuras() {
        return infraestructuraRepository.findAll();
    }

    public Infraestructura buscarInfraestructuraPorId(Long id) {
        return infraestructuraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Infraestructura no encontrada con ID: " + id));
    }

    public Infraestructura guardarInfraestructura(Infraestructura infraestructura) {
        return infraestructuraRepository.save(infraestructura);
    }

    public Infraestructura actualizarInfraestructura(Long id, Infraestructura infraestructura) {

        Infraestructura infraestructuraExistente =
                infraestructuraRepository.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Infraestructura no encontrada con ID: " + id));

        infraestructuraExistente.setNombre(infraestructura.getNombre());
        infraestructuraExistente.setTipo(infraestructura.getTipo());
        infraestructuraExistente.setUbicacion(infraestructura.getUbicacion());
        infraestructuraExistente.setDescripcion(infraestructura.getDescripcion());
        infraestructuraExistente.setEstado(infraestructura.getEstado());

        return infraestructuraRepository.save(infraestructuraExistente);
    }

    public void eliminarInfraestructura(Long id) {
        if (!infraestructuraRepository.existsById(id)) {
            throw new ResourceNotFoundException("Infraestructura no encontrada con ID: " + id);
        }
        infraestructuraRepository.deleteById(id);
    }
}
