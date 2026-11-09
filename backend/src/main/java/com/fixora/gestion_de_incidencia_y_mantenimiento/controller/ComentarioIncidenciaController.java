package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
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

@Tag(name = "Comentarios", description = "Comentarios del equipo sobre una incidencia")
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

    @Operation(summary = "Listar comentarios", description = "Requiere un JWT válido.")
    @GetMapping
    public ResponseEntity<List<ComentarioIncidencia>> listarComentarios() {
        return ResponseEntity.ok(comentarioService.listarComentarios());
    }

    @Operation(summary = "Obtener un comentario por ID", description = "Requiere un JWT válido.")
    @GetMapping("/{id}")
    public ResponseEntity<ComentarioIncidencia> buscarComentarioPorId(@PathVariable Long id) {
        return ResponseEntity.ok(comentarioService.buscarComentarioPorId(id));
    }

    @Operation(summary = "Comentar una incidencia (autor y fecha los asigna el servidor)", description = "Requiere un JWT válido.")
    @PostMapping
    public ResponseEntity<ComentarioIncidencia> guardarComentario(
            @Valid @RequestBody ComentarioIncidencia comentario,
            @AuthenticationPrincipal Jwt jwt) {
        comentario.setAutor(usuarioActualService.desdeJwt(jwt));
        comentario.setFechaCreacion(java.time.LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(comentarioService.guardarComentario(comentario));
    }

    @Operation(summary = "Editar un comentario (autor o ADMIN)", description = "Requiere un JWT válido.")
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
    @Operation(summary = "Eliminar un comentario", description = "Requiere rol ADMIN.")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarComentario(@PathVariable Long id) {
        comentarioService.eliminarComentario(id);
        return ResponseEntity.noContent().build();
    }
}