package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.CategoriaInfraestructuraService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@Tag(name = "Categorías de infraestructura", description = "Clasificación de los activos del inventario")
@RestController
@RequestMapping("/api/categorias-infraestructura")
public class CategoriaInfraestructuraController {

    private final CategoriaInfraestructuraService categoriaService;

    public CategoriaInfraestructuraController(CategoriaInfraestructuraService categoriaService) {
        this.categoriaService = categoriaService;
    }

    @Operation(summary = "Listar categorías", description = "Requiere un JWT válido.")
    @GetMapping
    public ResponseEntity<List<CategoriaInfraestructura>> listarCategorias() {
        return ResponseEntity.ok(categoriaService.listarCategorias());
    }

    @Operation(summary = "Obtener una categoría por ID", description = "Requiere un JWT válido.")
    @GetMapping("/{id}")
    public ResponseEntity<CategoriaInfraestructura> buscarCategoriaPorId(@PathVariable Long id) {
        return ResponseEntity.ok(categoriaService.buscarCategoriaPorId(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crear una categoría", description = "Requiere rol ADMIN.")
    @PostMapping
    public ResponseEntity<CategoriaInfraestructura> guardarCategoria(
            @Valid @RequestBody CategoriaInfraestructura categoria) {
        return ResponseEntity.status(HttpStatus.CREATED).body(categoriaService.guardarCategoria(categoria));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar una categoría", description = "Requiere rol ADMIN.")
    @PutMapping("/{id}")
    public ResponseEntity<CategoriaInfraestructura> actualizarCategoria(
            @PathVariable Long id,
            @Valid @RequestBody CategoriaInfraestructura categoria) {
        return ResponseEntity.ok(categoriaService.actualizarCategoria(id, categoria));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Eliminar una categoría (solo si no tiene activos)", description = "Requiere rol ADMIN.")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarCategoria(@PathVariable Long id) {
        categoriaService.eliminarCategoria(id);
        return ResponseEntity.noContent().build();
    }
}