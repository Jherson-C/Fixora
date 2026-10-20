package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.IncidenciaService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioActualService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/incidencias")
public class IncidenciaController {

    private final IncidenciaService incidenciaService;
    private final UsuarioActualService usuarioActualService;

    public IncidenciaController(IncidenciaService incidenciaService, UsuarioActualService usuarioActualService) {
        this.incidenciaService = incidenciaService;
        this.usuarioActualService = usuarioActualService;
    }

    @GetMapping
    public ResponseEntity<List<Incidencia>> listarIncidencias() {
        return ResponseEntity.ok(incidenciaService.listarIncidencias());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Incidencia> buscarIncidenciaPorId(@PathVariable Long id) {
        return ResponseEntity.ok(incidenciaService.buscarIncidenciaPorId(id));
    }

    @PostMapping
    public ResponseEntity<Incidencia> guardarIncidencia(
            @Valid @RequestBody Incidencia incidencia,
            @AuthenticationPrincipal Jwt jwt) {
        incidencia.setUsuario(usuarioActualService.desdeJwt(jwt));
        return ResponseEntity.status(HttpStatus.CREATED).body(incidenciaService.guardarIncidencia(incidencia));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Incidencia> actualizarIncidencia(
            @PathVariable Long id,
            @Valid @RequestBody Incidencia incidencia,
            @AuthenticationPrincipal Jwt jwt) {
        Incidencia existente = incidenciaService.buscarIncidenciaPorId(id);
        Usuario actual = usuarioActualService.verificarGestorOPropietario(jwt, existente.getUsuario());

        boolean cambiaEstado = !existente.getEstado().equals(incidencia.getEstado());
        if (cambiaEstado && "USER".equals(actual.getRol())) {
            throw new AccessDeniedException("Solo administradores o tecnicos pueden cambiar el estado de la incidencia");
        }

        return ResponseEntity.ok(incidenciaService.actualizarIncidencia(id, incidencia));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarIncidencia(@PathVariable Long id) {
        incidenciaService.eliminarIncidencia(id);
        return ResponseEntity.noContent().build();
    }
}