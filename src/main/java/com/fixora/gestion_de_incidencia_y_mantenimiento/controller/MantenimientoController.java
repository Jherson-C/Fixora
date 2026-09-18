package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.MantenimientoService;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/mantenimientos")
public class MantenimientoController {

    private final MantenimientoService mantenimientoService;

    public MantenimientoController(MantenimientoService mantenimientoService) {
        this.mantenimientoService = mantenimientoService;
    }

    @GetMapping
    public List<Mantenimiento> listarMantenimientos() {
        return mantenimientoService.listarMantenimientos();
    }

    @GetMapping("/{id}")
    public Mantenimiento buscarMantenimientoPorId(@PathVariable Long id) {
        return mantenimientoService.buscarMantenimientoPorId(id);
    }

    @PostMapping
    public Mantenimiento guardarMantenimiento(
        @Valid @RequestBody Mantenimiento mantenimiento) {

        return mantenimientoService.guardarMantenimiento(mantenimiento);
}

    @PutMapping("/{id}")
    public Mantenimiento actualizarMantenimiento(
        @PathVariable Long id,
        @Valid @RequestBody Mantenimiento mantenimiento) {

        return mantenimientoService.actualizarMantenimiento(id, mantenimiento);
}

    @DeleteMapping("/{id}")
    public void eliminarMantenimiento(@PathVariable Long id) {
        mantenimientoService.eliminarMantenimiento(id);
    }
}
