package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.InfraestructuraService;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/infraestructuras")
public class InfraestructuraController {

    private final InfraestructuraService infraestructuraService;

    public InfraestructuraController(InfraestructuraService infraestructuraService) {
        this.infraestructuraService = infraestructuraService;
    }

    @GetMapping
    public List<Infraestructura> listarInfraestructuras() {
        return infraestructuraService.listarInfraestructuras();
    }

    @GetMapping("/{id}")
    public Infraestructura buscarInfraestructuraPorId(@PathVariable Long id) {
        return infraestructuraService.buscarInfraestructuraPorId(id);
    }

    @PostMapping
    public Infraestructura guardarInfraestructura(
        @Valid @RequestBody Infraestructura infraestructura) {
        return infraestructuraService.guardarInfraestructura(infraestructura);
}

    @PutMapping("/{id}")
    public Infraestructura actualizarInfraestructura(
        @PathVariable Long id,
        @Valid @RequestBody Infraestructura infraestructura) {

        return infraestructuraService.actualizarInfraestructura(id, infraestructura);
}

    @DeleteMapping("/{id}")
    public void eliminarInfraestructura(@PathVariable Long id) {
        infraestructuraService.eliminarInfraestructura(id);
    }
}