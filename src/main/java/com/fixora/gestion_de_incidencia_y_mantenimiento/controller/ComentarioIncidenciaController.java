package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.ComentarioIncidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.ComentarioIncidenciaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/comentarios-incidencia")
public class ComentarioIncidenciaController {

    private final ComentarioIncidenciaService comentarioService;

    public ComentarioIncidenciaController(ComentarioIncidenciaService comentarioService) {
        this.comentarioService = comentarioService;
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
            @Valid @RequestBody ComentarioIncidencia comentario) {
        return ResponseEntity.status(HttpStatus.CREATED).body(comentarioService.guardarComentario(comentario));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ComentarioIncidencia> actualizarComentario(
            @PathVariable Long id,
            @Valid @RequestBody ComentarioIncidencia comentario) {
        return ResponseEntity.ok(comentarioService.actualizarComentario(id, comentario));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarComentario(@PathVariable Long id) {
        comentarioService.eliminarComentario(id);
        return ResponseEntity.noContent().build();
    }
}