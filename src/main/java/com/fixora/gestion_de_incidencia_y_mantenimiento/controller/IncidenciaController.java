package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.IncidenciaService;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/incidencias")
public class IncidenciaController {

    private final IncidenciaService incidenciaService;

    public IncidenciaController(IncidenciaService incidenciaService) {
        this.incidenciaService = incidenciaService;
    }

    @GetMapping
    public List<Incidencia> listarIncidencias() {
        return incidenciaService.listarIncidencias();
    }

    @GetMapping("/{id}")
    public Incidencia buscarIncidenciaPorId(@PathVariable Long id) {
        return incidenciaService.buscarIncidenciaPorId(id);
    }

    @PostMapping
    public Incidencia guardarIncidencia(
        @Valid @RequestBody Incidencia incidencia) {

        return incidenciaService.guardarIncidencia(incidencia);
}

    @PutMapping("/{id}")
    public Incidencia actualizarIncidencia(
        @PathVariable Long id,
        @Valid @RequestBody Incidencia incidencia) {

        return incidenciaService.actualizarIncidencia(id, incidencia);
}

    @DeleteMapping("/{id}")
    public void eliminarIncidencia(@PathVariable Long id) {
        incidenciaService.eliminarIncidencia(id);
    }
}