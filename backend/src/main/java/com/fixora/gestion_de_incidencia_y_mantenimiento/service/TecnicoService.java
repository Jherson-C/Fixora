package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Tecnico;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.TecnicoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TecnicoService {

    private final TecnicoRepository tecnicoRepository;

    public TecnicoService(TecnicoRepository tecnicoRepository) {
        this.tecnicoRepository = tecnicoRepository;
    }

    public List<Tecnico> listarTecnicos() {
        return tecnicoRepository.findAll();
    }

    public Tecnico buscarTecnicoPorId(Long id) {
        return tecnicoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico no encontrado con ID: " + id));
    }

    public Tecnico guardarTecnico(Tecnico tecnico) {
        return tecnicoRepository.save(tecnico);
    }

    public Tecnico actualizarTecnico(Long id, Tecnico tecnico) {

        Tecnico tecnicoExistente = tecnicoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico no encontrado con ID: " + id));

        tecnicoExistente.setNombre(tecnico.getNombre());
        tecnicoExistente.setApellido(tecnico.getApellido());
        tecnicoExistente.setEspecialidad(tecnico.getEspecialidad());
        tecnicoExistente.setCorreo(tecnico.getCorreo());
        tecnicoExistente.setTelefono(tecnico.getTelefono());

        return tecnicoRepository.save(tecnicoExistente);
    }

    public void eliminarTecnico(Long id) {
        if (!tecnicoRepository.existsById(id)) {
            throw new ResourceNotFoundException("Técnico no encontrado con ID: " + id);
        }
        tecnicoRepository.deleteById(id);
    }
}