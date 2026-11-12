package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.HistorialEstado;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.HistorialEstadoRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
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

    /**
     * Registra automáticamente un cambio de estado de una incidencia.
     * Lo invoca el controlador de incidencias; el cliente ya no tiene que hacerlo.
     */
    public HistorialEstado registrarCambio(Incidencia incidencia, String anterior, String nuevo, Usuario autor) {
        return historialRepository.save(new HistorialEstado(incidencia, anterior, nuevo, LocalDateTime.now(), autor));
    }

    public HistorialEstado actualizarHistorial(Long id, HistorialEstado historial) {
        HistorialEstado historialExistente = historialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Historial de estado no encontrado con ID: " + id));

        historialExistente.setIncidencia(historial.getIncidencia());
        historialExistente.setEstadoAnterior(historial.getEstadoAnterior());
        historialExistente.setEstadoNuevo(historial.getEstadoNuevo());
        historialExistente.setFechaCambio(historial.getFechaCambio());

        return historialRepository.save(historialExistente);
    }

    public void eliminarHistorial(Long id) {
        if (!historialRepository.existsById(id)) {
            throw new ResourceNotFoundException("Historial de estado no encontrado con ID: " + id);
        }
        historialRepository.deleteById(id);
    }
}
