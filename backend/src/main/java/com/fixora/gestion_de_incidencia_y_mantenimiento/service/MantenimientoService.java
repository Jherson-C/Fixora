package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ReglaNegocioException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Tecnico;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.IncidenciaRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.MantenimientoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.TecnicoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.util.Estados;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MantenimientoService {

    private final MantenimientoRepository mantenimientoRepository;
    private final IncidenciaRepository incidenciaRepository;
    private final TecnicoRepository tecnicoRepository;

    public MantenimientoService(MantenimientoRepository mantenimientoRepository,
                                IncidenciaRepository incidenciaRepository,
                                TecnicoRepository tecnicoRepository) {
        this.mantenimientoRepository = mantenimientoRepository;
        this.incidenciaRepository = incidenciaRepository;
        this.tecnicoRepository = tecnicoRepository;
    }

    public List<Mantenimiento> listarMantenimientos() {
        return mantenimientoRepository.findAll();
    }

    public Mantenimiento buscarMantenimientoPorId(Long id) {
        return mantenimientoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Mantenimiento no encontrado con ID: " + id));
    }

    public Mantenimiento guardarMantenimiento(Mantenimiento mantenimiento) {
        Incidencia incidencia = resolverIncidencia(mantenimiento);
        // Regla: no se programan intervenciones sobre incidencias ya resueltas o cerradas.
        if (Estados.INCIDENCIA_CERRADOS.contains(Estados.normalizar(incidencia.getEstado()))) {
            throw new ReglaNegocioException("La incidencia INC-" + incidencia.getId()
                    + " ya está resuelta o cerrada; no se le pueden programar mantenimientos.");
        }

        // 👉 REQUISITO 17: No permitir dos mantenimientos abiertos para la misma incidencia
        boolean tieneMantenimientoAbierto = mantenimientoRepository
                .findByIncidenciaId(incidencia.getId())
                .stream()
                .anyMatch(m -> {
                    String estadoNorm = Estados.normalizar(m.getEstado());
                    return !"COMPLETADO".equals(estadoNorm) && 
                           !"TERMINADO".equals(estadoNorm) && 
                           !"CANCELADO".equals(estadoNorm);
                });

        if (tieneMantenimientoAbierto) {
            throw new ReglaNegocioException("Ya existe un mantenimiento abierto o en curso para esta incidencia.");
        }

        mantenimiento.setIncidencia(incidencia);
        mantenimiento.setTecnico(resolverTecnico(mantenimiento));
        mantenimiento.setEstado(Estados.validar(mantenimiento.getEstado(), Estados.MANTENIMIENTO, "mantenimiento"));
        validarFechas(mantenimiento);
        return mantenimientoRepository.save(mantenimiento);
    }

    public Mantenimiento actualizarMantenimiento(Long id, Mantenimiento mantenimiento) {

        Mantenimiento mantenimientoExistente =
                mantenimientoRepository.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Mantenimiento no encontrado con ID: " + id));

        String nuevoEstado = Estados.normalizar(mantenimiento.getEstado());
        if (!nuevoEstado.equals(Estados.normalizar(mantenimientoExistente.getEstado()))) {
            nuevoEstado = Estados.validar(nuevoEstado, Estados.MANTENIMIENTO, "mantenimiento");
        }

        mantenimientoExistente.setDescripcion(mantenimiento.getDescripcion());
        mantenimientoExistente.setFechaInicio(mantenimiento.getFechaInicio());
        mantenimientoExistente.setFechaFin(mantenimiento.getFechaFin());
        mantenimientoExistente.setEstado(nuevoEstado);
        mantenimientoExistente.setObservaciones(mantenimiento.getObservaciones());
        mantenimientoExistente.setIncidencia(resolverIncidencia(mantenimiento));
        mantenimientoExistente.setTecnico(resolverTecnico(mantenimiento));
        validarFechas(mantenimientoExistente);

        return mantenimientoRepository.save(mantenimientoExistente);
    }

    public void eliminarMantenimiento(Long id) {
        if (!mantenimientoRepository.existsById(id)) {
            throw new ResourceNotFoundException("Mantenimiento no encontrado con ID: " + id);
        }
        mantenimientoRepository.deleteById(id);
    }

    /** fecha_fin >= fecha_inicio, y un mantenimiento COMPLETADO debe tener fecha_fin. */
    private void validarFechas(Mantenimiento m) {
        if (m.getFechaFin() != null && m.getFechaFin().isBefore(m.getFechaInicio())) {
            throw new ReglaNegocioException("La fecha de fin no puede ser anterior a la fecha de inicio.");
        }
        if ("COMPLETADO".equals(m.getEstado()) && m.getFechaFin() == null) {
            throw new ReglaNegocioException("Un mantenimiento COMPLETADO debe registrar su fecha de fin.");
        }
    }

    private Incidencia resolverIncidencia(Mantenimiento m) {
        Long id = m.getIncidencia() == null ? null : m.getIncidencia().getId();
        if (id == null) {
            throw new ReglaNegocioException("La incidencia asociada es obligatoria.");
        }
        return incidenciaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Incidencia no encontrada con ID: " + id));
    }

    private Tecnico resolverTecnico(Mantenimiento m) {
        Long id = m.getTecnico() == null ? null : m.getTecnico().getId();
        if (id == null) {
            throw new ReglaNegocioException("El técnico asignado es obligatorio.");
        }
        return tecnicoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Técnico no encontrado con ID: " + id));
    }
}
