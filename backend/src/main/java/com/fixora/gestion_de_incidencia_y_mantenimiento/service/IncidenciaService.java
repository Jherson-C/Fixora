package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.IncidenciaRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.IncidenciaSpecs;
import com.fixora.gestion_de_incidencia_y_mantenimiento.util.Estados;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

@Service
public class IncidenciaService {

    private final IncidenciaRepository incidenciaRepository;

    public IncidenciaService(IncidenciaRepository incidenciaRepository) {
        this.incidenciaRepository = incidenciaRepository;
    }

    public List<Incidencia> listarIncidencias() {
        return incidenciaRepository.findAll();
    }

    /** Filtros opcionales del listado paginado (los nulos/vacíos se ignoran). */
    public record Filtros(String q, String estado, Boolean activas, Long categoriaId,
                          Long infraestructuraId, String asignacion, Long usuarioId) {
    }

    public Page<Incidencia> buscarPaginado(Filtros f, Pageable pageable) {
        // Spring Data 4 no admite nulos en allOf: se descartan los filtros no usados.
        Specification<Incidencia> spec = Specification.allOf(Stream.of(
                IncidenciaSpecs.texto(f.q()),
                IncidenciaSpecs.estado(f.estado()),
                IncidenciaSpecs.soloActivas(f.activas()),
                IncidenciaSpecs.categoria(f.categoriaId()),
                IncidenciaSpecs.infraestructura(f.infraestructuraId()),
                IncidenciaSpecs.asignacion(f.asignacion()),
                IncidenciaSpecs.reportadaPor(f.usuarioId()))
                .filter(Objects::nonNull)
                .toList());
        return incidenciaRepository.findAll(spec, pageable);
    }

    public Incidencia buscarIncidenciaPorId(Long id) {
        return incidenciaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Incidencia no encontrada con ID: " + id));
    }

    /** Regla: toda incidencia nueva nace ABIERTA, sin importar lo que envíe el cliente. */
    @Transactional
    public Incidencia guardarIncidencia(Incidencia incidencia) {
        // Red de seguridad: el controlador siempre lo asigna desde el JWT.
        if (incidencia.getUsuario() == null) {
            throw new IllegalArgumentException("El usuario es obligatorio");
        }
        incidencia.setEstado("ABIERTA");
        return incidenciaRepository.save(incidencia);
    }

    /** El cambio de estado y su persistencia se confirman o revierten juntos. */
    @Transactional
    public Incidencia actualizarIncidencia(Long id, Incidencia incidencia) {

        Incidencia incidenciaExistente =
                incidenciaRepository.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Incidencia no encontrada con ID: " + id));

        // Solo se valida el estado si cambia: así no se bloquea la edición de registros con valores heredados.
        String nuevoEstado = Estados.normalizar(incidencia.getEstado());
        if (!nuevoEstado.equals(Estados.normalizar(incidenciaExistente.getEstado()))) {
            nuevoEstado = Estados.validar(nuevoEstado, Estados.INCIDENCIA, "incidencia");
        }

        incidenciaExistente.setTitulo(incidencia.getTitulo());
        incidenciaExistente.setDescripcion(incidencia.getDescripcion());
        incidenciaExistente.setEstado(nuevoEstado);
        incidenciaExistente.setInfraestructura(incidencia.getInfraestructura());

        if (Estados.INCIDENCIA_CERRADOS.contains(nuevoEstado)) {
            cerrarOrdenesActivas(incidenciaExistente);
        }

        return incidenciaRepository.save(incidenciaExistente);
    }

    /**
     * Una incidencia resuelta o cerrada no deja órdenes abiertas que sigan ocupando al técnico:
     * las programadas se cancelan y las que estaban en ejecución se dan por completadas.
     */
    private void cerrarOrdenesActivas(Incidencia incidencia) {
        LocalDateTime ahora = LocalDateTime.now();
        for (Mantenimiento m : incidencia.getMantenimientos()) {
            String estado = Estados.normalizar(m.getEstado());
            if (!Estados.MANTENIMIENTO_ACTIVOS.contains(estado)) {
                continue;
            }
            if ("PROGRAMADO".equals(estado)) {
                m.setEstado("CANCELADO");
            } else {
                m.setEstado("COMPLETADO");
                if (m.getFechaFin() == null) {
                    m.setFechaFin(m.getFechaInicio() != null && m.getFechaInicio().isAfter(ahora) ? m.getFechaInicio() : ahora);
                }
            }
        }
    }

    /**
     * Al asignar un técnico, una incidencia ABIERTA pasa a EN_PROGRESO.
     * Devuelve true si cambió el estado (el llamador registra el historial).
     */
    @Transactional
    public boolean iniciarAtencion(Incidencia incidencia) {
        if (incidencia == null || !"ABIERTA".equals(Estados.normalizar(incidencia.getEstado()))) {
            return false;
        }
        incidencia.setEstado("EN_PROGRESO");
        incidenciaRepository.save(incidencia);
        return true;
    }

    @Transactional
    public void eliminarIncidencia(Long id) {
        if (!incidenciaRepository.existsById(id)) {
            throw new ResourceNotFoundException("Incidencia no encontrada con ID: " + id);
        }
        incidenciaRepository.deleteById(id);
    }
}
