package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.MaterialUsado;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.MaterialUsadoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/materiales-usados")
public class MaterialUsadoController {

    private final MaterialUsadoService materialService;

    public MaterialUsadoController(MaterialUsadoService materialService) {
        this.materialService = materialService;
    }

    @GetMapping
    public ResponseEntity<List<MaterialUsado>> listarMateriales() {
        return ResponseEntity.ok(materialService.listarMateriales());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MaterialUsado> buscarMaterialPorId(@PathVariable Long id) {
        return ResponseEntity.ok(materialService.buscarMaterialPorId(id));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO')")
    @PostMapping
    public ResponseEntity<MaterialUsado> guardarMaterial(
            @Valid @RequestBody MaterialUsado material) {
        return ResponseEntity.status(HttpStatus.CREATED).body(materialService.guardarMaterial(material));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO')")
    @PutMapping("/{id}")
    public ResponseEntity<MaterialUsado> actualizarMaterial(
            @PathVariable Long id,
            @Valid @RequestBody MaterialUsado material) {
        return ResponseEntity.ok(materialService.actualizarMaterial(id, material));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarMaterial(@PathVariable Long id) {
        materialService.eliminarMaterial(id);
        return ResponseEntity.noContent().build();
    }
}