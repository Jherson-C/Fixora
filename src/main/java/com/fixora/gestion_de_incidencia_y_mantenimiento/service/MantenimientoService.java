package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.MantenimientoRepository;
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
        return mantenimientoRepository.findById(id).orElse(null);
    }

    public Mantenimiento guardarMantenimiento(Mantenimiento mantenimiento) {
        return mantenimientoRepository.save(mantenimiento);
    }

    public Mantenimiento actualizarMantenimiento(Long id, Mantenimiento mantenimiento) {

        Mantenimiento mantenimientoExistente =
                mantenimientoRepository.findById(id).orElse(null);

        if (mantenimientoExistente == null) {
            return null;
        }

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
        mantenimientoRepository.deleteById(id);
    }
}