package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.InfraestructuraService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/infraestructuras")
public class InfraestructuraController {

    private final InfraestructuraService infraestructuraService;

    public InfraestructuraController(InfraestructuraService infraestructuraService) {
        this.infraestructuraService = infraestructuraService;
    }

    @GetMapping
    public ResponseEntity<List<Infraestructura>> listarInfraestructuras() {
        return ResponseEntity.ok(infraestructuraService.listarInfraestructuras());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Infraestructura> buscarInfraestructuraPorId(@PathVariable Long id) {
        return ResponseEntity.ok(infraestructuraService.buscarInfraestructuraPorId(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<Infraestructura> guardarInfraestructura(
            @Valid @RequestBody Infraestructura infraestructura) {
        return ResponseEntity.status(HttpStatus.CREATED).body(infraestructuraService.guardarInfraestructura(infraestructura));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Infraestructura> actualizarInfraestructura(
            @PathVariable Long id,
            @Valid @RequestBody Infraestructura infraestructura) {
        return ResponseEntity.ok(infraestructuraService.actualizarInfraestructura(id, infraestructura));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarInfraestructura(@PathVariable Long id) {
        infraestructuraService.eliminarInfraestructura(id);
        return ResponseEntity.noContent().build();
    }
}