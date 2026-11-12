package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceConflictException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Tecnico;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.MantenimientoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.TecnicoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.util.Estados;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class TecnicoService {

    private final TecnicoRepository tecnicoRepository;
    private final MantenimientoRepository mantenimientoRepository;

    public TecnicoService(TecnicoRepository tecnicoRepository, MantenimientoRepository mantenimientoRepository) {
        this.tecnicoRepository = tecnicoRepository;
        this.mantenimientoRepository = mantenimientoRepository;
    }

    public List<Tecnico> listarTecnicos() {
        return tecnicoRepository.findAll();
    }

    public Tecnico buscarTecnicoPorId(Long id) {
        return tecnicoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico no encontrado con ID: " + id));
    }

    public Tecnico guardarTecnico(Tecnico tecnico) {
        tecnico.setCorreo(normalizarCorreo(tecnico.getCorreo()));
        if (tecnicoRepository.existsByCorreoIgnoreCase(tecnico.getCorreo())) {
            throw new ResourceConflictException("Ya existe un técnico con el correo " + tecnico.getCorreo());
        }
        return tecnicoRepository.save(tecnico);
    }

    public Tecnico actualizarTecnico(Long id, Tecnico tecnico) {

        Tecnico tecnicoExistente = tecnicoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico no encontrado con ID: " + id));

        String correo = normalizarCorreo(tecnico.getCorreo());
        if (tecnicoRepository.existsByCorreoIgnoreCaseAndIdNot(correo, id)) {
            throw new ResourceConflictException("Ya existe otro técnico con el correo " + correo);
        }

        tecnicoExistente.setNombre(tecnico.getNombre());
        tecnicoExistente.setApellido(tecnico.getApellido());
        tecnicoExistente.setEspecialidad(tecnico.getEspecialidad());
        tecnicoExistente.setCorreo(correo);
        tecnicoExistente.setTelefono(tecnico.getTelefono());

        return tecnicoRepository.save(tecnicoExistente);
    }

    /**
     * Regla: un técnico con órdenes activas no se puede eliminar (la relación es
     * en cascada y se perderían mantenimientos en curso). Primero hay que reasignarlas.
     */
    public void eliminarTecnico(Long id) {
        if (!tecnicoRepository.existsById(id)) {
            throw new ResourceNotFoundException("Técnico no encontrado con ID: " + id);
        }
        long activos = mantenimientoRepository.countByTecnicoIdAndEstadoIn(id, Estados.MANTENIMIENTO_ACTIVOS);
        if (activos > 0) {
            throw new ResourceConflictException("El técnico tiene " + activos
                    + " mantenimiento(s) activo(s). Reasígnalos o ciérralos antes de eliminarlo.");
        }
        tecnicoRepository.deleteById(id);
    }

    private String normalizarCorreo(String correo) {
        return correo == null ? null : correo.trim().toLowerCase(Locale.ROOT);
    }
}
