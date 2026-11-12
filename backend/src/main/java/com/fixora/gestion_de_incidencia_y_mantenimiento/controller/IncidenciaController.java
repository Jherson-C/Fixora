package com.fixora.gestion_de_incidencia_y_mantenimiento.controller;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.HistorialEstadoService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.IncidenciaService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioActualService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.util.Estados;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Incidencias", description = "Reporte y seguimiento de fallos en la infraestructura")
@RestController
@RequestMapping("/api/incidencias")
public class IncidenciaController {

    private final IncidenciaService incidenciaService;
    private final UsuarioActualService usuarioActualService;
    private final HistorialEstadoService historialEstadoService;

    public IncidenciaController(IncidenciaService incidenciaService,
                                UsuarioActualService usuarioActualService,
                                HistorialEstadoService historialEstadoService) {
        this.incidenciaService = incidenciaService;
        this.usuarioActualService = usuarioActualService;
        this.historialEstadoService = historialEstadoService;
    }

    @Operation(summary = "Listar todas las incidencias",
            description = "Lista completa sin paginar (para catálogos y métricas). Para tablas use /paginado.")
    @GetMapping
    public ResponseEntity<List<Incidencia>> listarIncidencias() {
        return ResponseEntity.ok(incidenciaService.listarIncidencias());
    }

    @Operation(summary = "Listar incidencias paginadas y filtradas",
            description = "Devuelve una página de resultados: { content: [...], page: { size, number, totalElements, totalPages } }. "
                    + "Parámetros de paginación: page (desde 0), size (máx. 100) y sort (p. ej. sort=id,desc).")
    @ApiResponse(responseCode = "200", description = "Página de incidencias")
    @ApiResponse(responseCode = "400", description = "Campo de ordenamiento no válido")
    @GetMapping("/paginado")
    public ResponseEntity<PagedModel<Incidencia>> listarIncidenciasPaginadas(
            @Parameter(description = "Texto libre: código (INC-0012), título, descripción, activo o reportante")
            @RequestParam(required = false) String q,
            @Parameter(description = "Estado exacto: " + "ABIERTA, EN_PROGRESO, PENDIENTE, RESUELTA, CERRADA")
            @RequestParam(required = false) String estado,
            @Parameter(description = "true = solo incidencias que siguen requiriendo atención")
            @RequestParam(required = false) Boolean activas,
            @Parameter(description = "ID de la categoría del activo afectado")
            @RequestParam(required = false) Long categoriaId,
            @Parameter(description = "ID del activo afectado")
            @RequestParam(required = false) Long infraestructuraId,
            @Parameter(description = "'con' = con mantenimiento asignado, 'sin' = sin mantenimiento")
            @RequestParam(required = false) String asignacion,
            @Parameter(description = "ID del usuario reportante (\"Mis incidencias\")")
            @RequestParam(required = false) Long usuarioId,
            @ParameterObject @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {

        var filtros = new IncidenciaService.Filtros(q, estado, activas, categoriaId, infraestructuraId, asignacion, usuarioId);
        return ResponseEntity.ok(new PagedModel<>(incidenciaService.buscarPaginado(filtros, pageable)));
    }

    @Operation(summary = "Obtener una incidencia por ID")
    @ApiResponse(responseCode = "404", description = "La incidencia no existe")
    @GetMapping("/{id}")
    public ResponseEntity<Incidencia> buscarIncidenciaPorId(@PathVariable Long id) {
        return ResponseEntity.ok(incidenciaService.buscarIncidenciaPorId(id));
    }

    @Operation(summary = "Reportar una incidencia",
            description = "El reportante se toma del JWT y el estado inicial siempre es ABIERTA.")
    @ApiResponse(responseCode = "201", description = "Incidencia creada")
    @ApiResponse(responseCode = "400", description = "Datos inválidos")
    @PostMapping
    public ResponseEntity<Incidencia> guardarIncidencia(
            @Valid @RequestBody Incidencia incidencia,
            @AuthenticationPrincipal Jwt jwt) {
        incidencia.setUsuario(usuarioActualService.desdeJwt(jwt));
        return ResponseEntity.status(HttpStatus.CREATED).body(incidenciaService.guardarIncidencia(incidencia));
    }

    @Operation(summary = "Actualizar una incidencia",
            description = "Puede editarla su reportante, un técnico o un administrador. Solo TECNICO/ADMIN cambian el estado; "
                    + "cada cambio de estado se registra automáticamente en el historial.")
    @ApiResponse(responseCode = "403", description = "Sin permisos para editar o para cambiar el estado")
    @ApiResponse(responseCode = "422", description = "Estado no válido")
    @PutMapping("/{id}")
    public ResponseEntity<Incidencia> actualizarIncidencia(
            @PathVariable Long id,
            @Valid @RequestBody Incidencia incidencia,
            @AuthenticationPrincipal Jwt jwt) {
        Incidencia existente = incidenciaService.buscarIncidenciaPorId(id);
        Usuario actual = usuarioActualService.verificarGestorOPropietario(jwt, existente.getUsuario());

        // Se captura antes de actualizar: el servicio modifica la misma entidad.
        String estadoAnterior = Estados.normalizar(existente.getEstado());
        String estadoNuevo = Estados.normalizar(incidencia.getEstado());
        boolean cambiaEstado = !estadoAnterior.equals(estadoNuevo);
        if (cambiaEstado && "USER".equals(actual.getRol())) {
            throw new AccessDeniedException("Solo administradores o tecnicos pueden cambiar el estado de la incidencia");
        }

        Incidencia actualizada = incidenciaService.actualizarIncidencia(id, incidencia);
        if (cambiaEstado) {
            historialEstadoService.registrarCambio(existente, estadoAnterior, estadoNuevo, actual);
        }
        return ResponseEntity.ok(actualizada);
    }

    @Operation(summary = "Eliminar una incidencia", description = "Requiere rol ADMIN. Borra también su historial y comentarios.")
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarIncidencia(@PathVariable Long id) {
        incidenciaService.eliminarIncidencia(id);
        return ResponseEntity.noContent().build();
    }
}
