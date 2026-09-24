package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.HistorialEstado;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.HistorialEstadoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/historial-estados")
public class HistorialEstadoController {

    private final HistorialEstadoService historialService;

    public HistorialEstadoController(HistorialEstadoService historialService) {
        this.historialService = historialService;
    }

    @GetMapping
    public ResponseEntity<List<HistorialEstado>> listarHistoriales() {
        return ResponseEntity.ok(historialService.listarHistoriales());
    }

    @GetMapping("/{id}")
    public ResponseEntity<HistorialEstado> buscarHistorialPorId(@PathVariable Long id) {
        return ResponseEntity.ok(historialService.buscarHistorialPorId(id));
    }

    @PostMapping
    public ResponseEntity<HistorialEstado> guardarHistorial(
            @Valid @RequestBody HistorialEstado historial) {
        return ResponseEntity.status(HttpStatus.CREATED).body(historialService.guardarHistorial(historial));
    }

    @PutMapping("/{id}")
    public ResponseEntity<HistorialEstado> actualizarHistorial(
            @PathVariable Long id,
            @Valid @RequestBody HistorialEstado historial) {
        return ResponseEntity.ok(historialService.actualizarHistorial(id, historial));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarHistorial(@PathVariable Long id) {
        historialService.eliminarHistorial(id);
        return ResponseEntity.noContent().build();
    }
}