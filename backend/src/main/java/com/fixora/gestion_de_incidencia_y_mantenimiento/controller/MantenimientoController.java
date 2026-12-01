package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.HistorialEstadoService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.IncidenciaService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.MantenimientoService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioActualService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@Tag(name = "Mantenimientos", description = "Órdenes de trabajo asociadas a incidencias")
@RestController
@RequestMapping("/api/mantenimientos")
public class MantenimientoController {

    private final MantenimientoService mantenimientoService;
    private final IncidenciaService incidenciaService;
    private final HistorialEstadoService historialEstadoService;
    private final UsuarioActualService usuarioActualService;

    public MantenimientoController(MantenimientoService mantenimientoService,
                                   IncidenciaService incidenciaService,
                                   HistorialEstadoService historialEstadoService,
                                   UsuarioActualService usuarioActualService) {
        this.mantenimientoService = mantenimientoService;
        this.incidenciaService = incidenciaService;
        this.historialEstadoService = historialEstadoService;
        this.usuarioActualService = usuarioActualService;
    }

    @Operation(summary = "Listar órdenes de mantenimiento", description = "Requiere un JWT válido.")
    @GetMapping
    public ResponseEntity<List<Mantenimiento>> listarMantenimientos() {
        return ResponseEntity.ok(mantenimientoService.listarMantenimientos());
    }

    @Operation(summary = "Obtener una orden por ID", description = "Requiere un JWT válido.")
    @GetMapping("/{id}")
    public ResponseEntity<Mantenimiento> buscarMantenimientoPorId(@PathVariable Long id) {
        return ResponseEntity.ok(mantenimientoService.buscarMantenimientoPorId(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crear una orden / asignar un técnico (la incidencia debe estar activa)",
            description = "Requiere rol ADMIN. Si la incidencia estaba ABIERTA pasa a EN_PROGRESO y queda en el historial.")
    @PostMapping
    public ResponseEntity<Mantenimiento> guardarMantenimiento(
            @Valid @RequestBody Mantenimiento mantenimiento,
            @AuthenticationPrincipal Jwt jwt) {
        Mantenimiento guardado = mantenimientoService.guardarMantenimiento(mantenimiento);
        if (incidenciaService.iniciarAtencion(guardado.getIncidencia())) {
            historialEstadoService.registrarCambio(guardado.getIncidencia(), "ABIERTA", "EN_PROGRESO",
                    usuarioActualService.desdeJwt(jwt));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(guardado);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO')")
    @Operation(summary = "Actualizar una orden (COMPLETADO exige fecha de fin)", description = "Requiere rol ADMIN o TECNICO.")
    @PutMapping("/{id}")
    public ResponseEntity<Mantenimiento> actualizarMantenimiento(
            @PathVariable Long id,
            @Valid @RequestBody Mantenimiento mantenimiento) {
        return ResponseEntity.ok(mantenimientoService.actualizarMantenimiento(id, mantenimiento));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Eliminar una orden", description = "Requiere rol ADMIN.")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarMantenimiento(@PathVariable Long id) {
        mantenimientoService.eliminarMantenimiento(id);
        return ResponseEntity.noContent().build();
    }
}
