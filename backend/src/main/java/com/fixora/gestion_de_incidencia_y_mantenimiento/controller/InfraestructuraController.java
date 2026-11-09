package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.InfraestructuraService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@Tag(name = "Infraestructura", description = "Inventario de activos tecnológicos")
@RestController
@RequestMapping("/api/infraestructuras")
public class InfraestructuraController {

    private final InfraestructuraService infraestructuraService;

    public InfraestructuraController(InfraestructuraService infraestructuraService) {
        this.infraestructuraService = infraestructuraService;
    }

    @Operation(summary = "Listar activos de infraestructura", description = "Requiere un JWT válido.")
    @GetMapping
    public ResponseEntity<List<Infraestructura>> listarInfraestructuras() {
        return ResponseEntity.ok(infraestructuraService.listarInfraestructuras());
    }

    @Operation(summary = "Obtener un activo por ID", description = "Requiere un JWT válido.")
    @GetMapping("/{id}")
    public ResponseEntity<Infraestructura> buscarInfraestructuraPorId(@PathVariable Long id) {
        return ResponseEntity.ok(infraestructuraService.buscarInfraestructuraPorId(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Registrar un activo (la categoría debe estar activa)", description = "Requiere rol ADMIN.")
    @PostMapping
    public ResponseEntity<Infraestructura> guardarInfraestructura(
            @Valid @RequestBody Infraestructura infraestructura) {
        return ResponseEntity.status(HttpStatus.CREATED).body(infraestructuraService.guardarInfraestructura(infraestructura));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar un activo", description = "Requiere rol ADMIN.")
    @PutMapping("/{id}")
    public ResponseEntity<Infraestructura> actualizarInfraestructura(
            @PathVariable Long id,
            @Valid @RequestBody Infraestructura infraestructura) {
        return ResponseEntity.ok(infraestructuraService.actualizarInfraestructura(id, infraestructura));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Eliminar un activo (solo sin incidencias abiertas)", description = "Requiere rol ADMIN.")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarInfraestructura(@PathVariable Long id) {
        infraestructuraService.eliminarInfraestructura(id);
        return ResponseEntity.noContent().build();
    }
}