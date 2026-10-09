package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.ComentarioIncidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.ComentarioIncidenciaService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioActualService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/comentarios-incidencia")
public class ComentarioIncidenciaController {

    private final ComentarioIncidenciaService comentarioService;
    private final UsuarioActualService usuarioActualService;

    public ComentarioIncidenciaController(
            ComentarioIncidenciaService comentarioService,
            UsuarioActualService usuarioActualService) {
        this.comentarioService = comentarioService;
        this.usuarioActualService = usuarioActualService;
    }

    @GetMapping
    public ResponseEntity<List<ComentarioIncidencia>> listarComentarios() {
        return ResponseEntity.ok(comentarioService.listarComentarios());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ComentarioIncidencia> buscarComentarioPorId(@PathVariable Long id) {
        return ResponseEntity.ok(comentarioService.buscarComentarioPorId(id));
    }

    @PostMapping
    public ResponseEntity<ComentarioIncidencia> guardarComentario(
            @Valid @RequestBody ComentarioIncidencia comentario,
            @AuthenticationPrincipal Jwt jwt) {
        comentario.setAutor(usuarioActualService.desdeJwt(jwt));
        return ResponseEntity.status(HttpStatus.CREATED).body(comentarioService.guardarComentario(comentario));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ComentarioIncidencia> actualizarComentario(
            @PathVariable Long id,
            @Valid @RequestBody ComentarioIncidencia comentario,
            @AuthenticationPrincipal Jwt jwt) {
        ComentarioIncidencia existente = comentarioService.buscarComentarioPorId(id);
        usuarioActualService.verificarPropietarioOAdmin(jwt, existente.getAutor());
        return ResponseEntity.ok(comentarioService.actualizarComentario(id, comentario));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarComentario(@PathVariable Long id) {
        comentarioService.eliminarComentario(id);
        return ResponseEntity.noContent().build();
    }
}