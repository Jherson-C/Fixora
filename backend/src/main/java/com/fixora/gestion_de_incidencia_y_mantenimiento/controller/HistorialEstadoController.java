package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.HistorialEstado;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.HistorialEstadoService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioActualService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@Tag(name = "Historial de estados", description = "Trazabilidad de los cambios de estado de incidencias")
@RestController
@RequestMapping("/api/historial-estados")
public class HistorialEstadoController {

    private final HistorialEstadoService historialService;
    private final UsuarioActualService usuarioActualService;

    public HistorialEstadoController(
            HistorialEstadoService historialService,
            UsuarioActualService usuarioActualService) {
        this.historialService = historialService;
        this.usuarioActualService = usuarioActualService;
    }

    @Operation(summary = "Listar el historial de estados", description = "Requiere un JWT válido.")
    @GetMapping
    public ResponseEntity<List<HistorialEstado>> listarHistoriales() {
        return ResponseEntity.ok(historialService.listarHistoriales());
    }

    @Operation(summary = "Obtener un registro de historial por ID", description = "Requiere un JWT válido.")
    @GetMapping("/{id}")
    public ResponseEntity<HistorialEstado> buscarHistorialPorId(@PathVariable Long id) {
        return ResponseEntity.ok(historialService.buscarHistorialPorId(id));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO')")
    @Operation(summary = "Registrar manualmente un cambio de estado", description = "Requiere rol ADMIN o TECNICO.")
    @PostMapping
    public ResponseEntity<HistorialEstado> guardarHistorial(
            @Valid @RequestBody HistorialEstado historial,
            @AuthenticationPrincipal Jwt jwt) {
        historial.setUsuarioQueCambio(usuarioActualService.desdeJwt(jwt));
        historial.setFechaCambio(java.time.LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(historialService.guardarHistorial(historial));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Corregir un registro de historial", description = "Requiere rol ADMIN.")
    @PutMapping("/{id}")
    public ResponseEntity<HistorialEstado> actualizarHistorial(
            @PathVariable Long id,
            @Valid @RequestBody HistorialEstado historial) {
        return ResponseEntity.ok(historialService.actualizarHistorial(id, historial));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Eliminar un registro de historial", description = "Requiere rol ADMIN.")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarHistorial(@PathVariable Long id) {
        historialService.eliminarHistorial(id);
        return ResponseEntity.noContent().build();
    }
}