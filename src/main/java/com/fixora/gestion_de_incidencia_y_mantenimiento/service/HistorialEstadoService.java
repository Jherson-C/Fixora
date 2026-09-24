package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.HistorialEstado;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.HistorialEstadoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class HistorialEstadoService {

    private final HistorialEstadoRepository historialRepository;

    public HistorialEstadoService(HistorialEstadoRepository historialRepository) {
        this.historialRepository = historialRepository;
    }

    public List<HistorialEstado> listarHistoriales() {
        return historialRepository.findAll();
    }

    public HistorialEstado buscarHistorialPorId(Long id) {
        return historialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Historial de estado no encontrado con ID: " + id));
    }

    public HistorialEstado guardarHistorial(HistorialEstado historial) {
        return historialRepository.save(historial);
    }

    public HistorialEstado actualizarHistorial(Long id, HistorialEstado historial) {
        HistorialEstado historialExistente = historialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Historial de estado no encontrado con ID: " + id));

        historialExistente.setIncidencia(historial.getIncidencia());
        historialExistente.setEstadoAnterior(historial.getEstadoAnterior());
        historialExistente.setEstadoNuevo(historial.getEstadoNuevo());
        historialExistente.setFechaCambio(historial.getFechaCambio());
        historialExistente.setUsuarioQueCambio(historial.getUsuarioQueCambio());

        return historialRepository.save(historialExistente);
    }

    public void eliminarHistorial(Long id) {
        if (!historialRepository.existsById(id)) {
            throw new ResourceNotFoundException("Historial de estado no encontrado con ID: " + id);
        }
        historialRepository.deleteById(id);
    }
}