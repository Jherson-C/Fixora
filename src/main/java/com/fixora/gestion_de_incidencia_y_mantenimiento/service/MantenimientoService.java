package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.MantenimientoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MantenimientoService {

    private final MantenimientoRepository mantenimientoRepository;

    public MantenimientoService(MantenimientoRepository mantenimientoRepository) {
        this.mantenimientoRepository = mantenimientoRepository;
    }

    public List<Mantenimiento> listarMantenimientos() {
        return mantenimientoRepository.findAll();
    }

    public Mantenimiento buscarMantenimientoPorId(Long id) {
        return mantenimientoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Mantenimiento no encontrado con ID: " + id));
    }

    public Mantenimiento guardarMantenimiento(Mantenimiento mantenimiento) {
        return mantenimientoRepository.save(mantenimiento);
    }

    public Mantenimiento actualizarMantenimiento(Long id, Mantenimiento mantenimiento) {

        Mantenimiento mantenimientoExistente =
                mantenimientoRepository.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Mantenimiento no encontrado con ID: " + id));

        mantenimientoExistente.setDescripcion(mantenimiento.getDescripcion());
        mantenimientoExistente.setFechaInicio(mantenimiento.getFechaInicio());
        mantenimientoExistente.setFechaFin(mantenimiento.getFechaFin());
        mantenimientoExistente.setEstado(mantenimiento.getEstado());
        mantenimientoExistente.setObservaciones(mantenimiento.getObservaciones());
        mantenimientoExistente.setIncidencia(mantenimiento.getIncidencia());
        mantenimientoExistente.setTecnico(mantenimiento.getTecnico());

        return mantenimientoRepository.save(mantenimientoExistente);
    }

    public void eliminarMantenimiento(Long id) {
        if (!mantenimientoRepository.existsById(id)) {
            throw new ResourceNotFoundException("Mantenimiento no encontrado con ID: " + id);
        }
        mantenimientoRepository.deleteById(id);
    }
}