package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.MantenimientoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/mantenimientos")
public class MantenimientoController {

    private final MantenimientoService mantenimientoService;

    public MantenimientoController(MantenimientoService mantenimientoService) {
        this.mantenimientoService = mantenimientoService;
    }

    @GetMapping
    public ResponseEntity<List<Mantenimiento>> listarMantenimientos() {
        return ResponseEntity.ok(mantenimientoService.listarMantenimientos());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Mantenimiento> buscarMantenimientoPorId(@PathVariable Long id) {
        return ResponseEntity.ok(mantenimientoService.buscarMantenimientoPorId(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<Mantenimiento> guardarMantenimiento(
            @Valid @RequestBody Mantenimiento mantenimiento) {
        return ResponseEntity.status(HttpStatus.CREATED).body(mantenimientoService.guardarMantenimiento(mantenimiento));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO')")
    @PutMapping("/{id}")
    public ResponseEntity<Mantenimiento> actualizarMantenimiento(
            @PathVariable Long id,
            @Valid @RequestBody Mantenimiento mantenimiento) {
        return ResponseEntity.ok(mantenimientoService.actualizarMantenimiento(id, mantenimiento));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarMantenimiento(@PathVariable Long id) {
        mantenimientoService.eliminarMantenimiento(id);
        return ResponseEntity.noContent().build();
    }
}
