package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Tecnico;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.TecnicoService;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/tecnicos")
public class TecnicoController {

    private final TecnicoService tecnicoService;

    public TecnicoController(TecnicoService tecnicoService) {
        this.tecnicoService = tecnicoService;
    }

    @GetMapping
    public List<Tecnico> listarTecnicos() {
        return tecnicoService.listarTecnicos();
    }

    @GetMapping("/{id}")
    public Tecnico buscarTecnicoPorId(@PathVariable Long id) {
        return tecnicoService.buscarTecnicoPorId(id);
    }

    @PostMapping
    public Tecnico guardarTecnico(
        @Valid @RequestBody Tecnico tecnico) {

        return tecnicoService.guardarTecnico(tecnico);
}

    @PutMapping("/{id}")
    public Tecnico actualizarTecnico(
        @PathVariable Long id,
        @Valid @RequestBody Tecnico tecnico) {

        return tecnicoService.actualizarTecnico(id, tecnico);
}

    @DeleteMapping("/{id}")
    public void eliminarTecnico(@PathVariable Long id) {
        tecnicoService.eliminarTecnico(id);
    }
}
