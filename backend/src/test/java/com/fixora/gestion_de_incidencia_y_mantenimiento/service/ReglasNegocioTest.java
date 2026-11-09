package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ReglaNegocioException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceConflictException;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.CategoriaInfraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Tecnico;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.CategoriaInfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.IncidenciaRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.InfraestructuraRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.MantenimientoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.TecnicoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReglasNegocioTest {

    @Mock
    private MantenimientoRepository mantenimientoRepository;
    @Mock
    private IncidenciaRepository incidenciaRepository;
    @Mock
    private TecnicoRepository tecnicoRepository;
    @Mock
    private CategoriaInfraestructuraRepository categoriaRepository;
    @Mock
    private InfraestructuraRepository infraestructuraRepository;

    private MantenimientoService mantenimientoService;
    private TecnicoService tecnicoService;
    private CategoriaInfraestructuraService categoriaService;
    private IncidenciaService incidenciaService;

    private final LocalDateTime inicio = LocalDateTime.of(2026, 11, 1, 9, 0);

    @BeforeEach
    void setUp() {
        mantenimientoService = new MantenimientoService(mantenimientoRepository, incidenciaRepository, tecnicoRepository);
        tecnicoService = new TecnicoService(tecnicoRepository, mantenimientoRepository);
        categoriaService = new CategoriaInfraestructuraService(categoriaRepository, infraestructuraRepository);
        incidenciaService = new IncidenciaService(incidenciaRepository);

        lenient().when(tecnicoRepository.findById(1L)).thenReturn(Optional.of(tecnico()));
        lenient().when(mantenimientoRepository.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private Incidencia incidencia(String estado) {
        Incidencia i = new Incidencia();
        i.setId(10L);
        i.setEstado(estado);
        return i;
    }

    private Tecnico tecnico() {
        Tecnico t = new Tecnico();
        t.setId(1L);
        return t;
    }

    private Mantenimiento mantenimiento(String estado, LocalDateTime fin) {
        Mantenimiento m = new Mantenimiento();
        m.setDescripcion("Cambio de disco");
        m.setEstado(estado);
        m.setFechaInicio(inicio);
        m.setFechaFin(fin);
        m.setIncidencia(incidencia(null));
        m.setTecnico(tecnico());
        return m;
    }

    // --- Mantenimientos ---

    @Test
    void mantenimiento_conFinAnteriorAlInicio_esRechazado() {
        when(incidenciaRepository.findById(10L)).thenReturn(Optional.of(incidencia("ABIERTA")));

        assertThatThrownBy(() -> mantenimientoService.guardarMantenimiento(
                mantenimiento("PROGRAMADO", inicio.minusHours(2))))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("fecha de fin");
    }

    @Test
    void mantenimiento_completadoSinFechaFin_esRechazado() {
        when(incidenciaRepository.findById(10L)).thenReturn(Optional.of(incidencia("EN_PROGRESO")));

        assertThatThrownBy(() -> mantenimientoService.guardarMantenimiento(mantenimiento("COMPLETADO", null)))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("COMPLETADO");
    }

    @Test
    void mantenimiento_sobreIncidenciaCerrada_esRechazado() {
        when(incidenciaRepository.findById(10L)).thenReturn(Optional.of(incidencia("CERRADA")));

        assertThatThrownBy(() -> mantenimientoService.guardarMantenimiento(mantenimiento("PROGRAMADO", null)))
                .isInstanceOf(ReglaNegocioException.class);
        verify(mantenimientoRepository, never()).save(any());
    }

    @Test
    void mantenimiento_conEstadoDesconocido_esRechazado() {
        when(incidenciaRepository.findById(10L)).thenReturn(Optional.of(incidencia("ABIERTA")));

        assertThatThrownBy(() -> mantenimientoService.guardarMantenimiento(mantenimiento("PLANIFICADO", null)))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("Valores permitidos");
    }

    @Test
    void mantenimiento_valido_normalizaEstadoYSeGuarda() {
        when(incidenciaRepository.findById(10L)).thenReturn(Optional.of(incidencia("ABIERTA")));

        Mantenimiento guardado = mantenimientoService.guardarMantenimiento(mantenimiento(" programado ", null));

        assertThat(guardado.getEstado()).isEqualTo("PROGRAMADO");
    }

    // --- Incidencias ---

    @Test
    void incidencia_nueva_siempreNaceAbierta() {
        when(incidenciaRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        Incidencia nueva = incidencia("CERRADA");
        nueva.setUsuario(new com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario());
        Incidencia guardada = incidenciaService.guardarIncidencia(nueva);

        assertThat(guardada.getEstado()).isEqualTo("ABIERTA");
    }

    @Test
    void incidencia_sinUsuario_esRechazada() {
        assertThatThrownBy(() -> incidenciaService.guardarIncidencia(incidencia("ABIERTA")))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // --- Técnicos ---

    @Test
    void tecnico_conCorreoDuplicado_daConflicto() {
        Tecnico nuevo = tecnico();
        nuevo.setCorreo("  Roberto@Fixora.com ");
        when(tecnicoRepository.existsByCorreoIgnoreCase("roberto@fixora.com")).thenReturn(true);

        assertThatThrownBy(() -> tecnicoService.guardarTecnico(nuevo)).isInstanceOf(ResourceConflictException.class);
    }

    @Test
    void tecnico_conOrdenesActivas_noSeElimina() {
        when(tecnicoRepository.existsById(1L)).thenReturn(true);
        when(mantenimientoRepository.countByTecnicoIdAndEstadoIn(eq(1L), anyCollection())).thenReturn(2L);

        assertThatThrownBy(() -> tecnicoService.eliminarTecnico(1L))
                .isInstanceOf(ResourceConflictException.class)
                .hasMessageContaining("2 mantenimiento");
        verify(tecnicoRepository, never()).deleteById(any());
    }

    // --- Categorías ---

    @Test
    void categoria_conActivos_noSeElimina() {
        when(categoriaRepository.existsById(5L)).thenReturn(true);
        when(infraestructuraRepository.countByCategoriaId(5L)).thenReturn(3L);

        assertThatThrownBy(() -> categoriaService.eliminarCategoria(5L))
                .isInstanceOf(ResourceConflictException.class)
                .hasMessageContaining("Desactívala");
    }

    @Test
    void categoria_conNombreDuplicado_daConflicto() {
        CategoriaInfraestructura c = new CategoriaInfraestructura();
        c.setNombre("Servidores ");
        when(categoriaRepository.existsByNombreIgnoreCase("Servidores")).thenReturn(true);

        assertThatThrownBy(() -> categoriaService.guardarCategoria(c)).isInstanceOf(ResourceConflictException.class);
    }
}
