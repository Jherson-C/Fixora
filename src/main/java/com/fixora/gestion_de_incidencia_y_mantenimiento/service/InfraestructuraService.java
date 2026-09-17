package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.InfraestructuraRepository;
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
        return infraestructuraRepository.findById(id).orElse(null);
    }

    public Infraestructura guardarInfraestructura(Infraestructura infraestructura) {
        return infraestructuraRepository.save(infraestructura);
    }

    public void eliminarInfraestructura(Long id) {
        infraestructuraRepository.deleteById(id);
    }
}
