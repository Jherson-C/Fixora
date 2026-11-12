package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Tecnico;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.TecnicoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@Tag(name = "Técnicos", description = "Personal técnico que ejecuta los mantenimientos")
@RestController
@RequestMapping("/api/tecnicos")
public class TecnicoController {

    private final TecnicoService tecnicoService;

    public TecnicoController(TecnicoService tecnicoService) {
        this.tecnicoService = tecnicoService;
    }

    @Operation(summary = "Listar técnicos", description = "Requiere un JWT válido.")
    @GetMapping
    public ResponseEntity<List<Tecnico>> listarTecnicos() {
        return ResponseEntity.ok(tecnicoService.listarTecnicos());
    }

    @Operation(summary = "Obtener un técnico por ID", description = "Requiere un JWT válido.")
    @GetMapping("/{id}")
    public ResponseEntity<Tecnico> buscarTecnicoPorId(@PathVariable Long id) {
        return ResponseEntity.ok(tecnicoService.buscarTecnicoPorId(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Registrar un técnico (correo único)", description = "Requiere rol ADMIN.")
    @PostMapping
    public ResponseEntity<Tecnico> guardarTecnico(
            @Valid @RequestBody Tecnico tecnico) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tecnicoService.guardarTecnico(tecnico));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar un técnico", description = "Requiere rol ADMIN.")
    @PutMapping("/{id}")
    public ResponseEntity<Tecnico> actualizarTecnico(
            @PathVariable Long id,
            @Valid @RequestBody Tecnico tecnico) {
        return ResponseEntity.ok(tecnicoService.actualizarTecnico(id, tecnico));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Eliminar un técnico (solo sin órdenes activas)", description = "Requiere rol ADMIN.")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarTecnico(@PathVariable Long id) {
        tecnicoService.eliminarTecnico(id);
        return ResponseEntity.noContent().build();
    }
}
