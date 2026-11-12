package com.fixora.gestion_de_incidencia_y_mantenimiento;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.UsuarioRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.HistorialEstadoService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.IncidenciaService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.MantenimientoService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.TecnicoService;
import com.fixora.gestion_de_incidencia_y_mantenimiento.service.UsuarioService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.JwtRequestPostProcessor;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SeguridadEndpointsTest {

    private static final String MAIL_DUENO = "dueno@test.com";
    private static final String MAIL_TECNICO = "tec@test.com";
    private static final String MAIL_AJENO = "ajeno@test.com";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UsuarioService usuarioService;
    @MockitoBean
    private MantenimientoService mantenimientoService;
    @MockitoBean
    private IncidenciaService incidenciaService;
    @MockitoBean
    private HistorialEstadoService historialEstadoService;
    @MockitoBean
    private TecnicoService tecnicoService;
    @MockitoBean
    private UsuarioRepository usuarioRepository;

    private Usuario dueno;
    private Usuario tecnico;
    private Usuario ajeno;

    @BeforeEach
    void preparar() {
        dueno = usuario(100L, MAIL_DUENO, "USER");
        tecnico = usuario(101L, MAIL_TECNICO, "TECNICO");
        ajeno = usuario(102L, MAIL_AJENO, "USER");

        lenient().when(usuarioRepository.findByCorreo(MAIL_DUENO)).thenReturn(Optional.of(dueno));
        lenient().when(usuarioRepository.findByCorreo(MAIL_TECNICO)).thenReturn(Optional.of(tecnico));
        lenient().when(usuarioRepository.findByCorreo(MAIL_AJENO)).thenReturn(Optional.of(ajeno));
    }

    private Usuario usuario(Long id, String correo, String rol) {
        Usuario u = new Usuario("Persona " + id, correo);
        u.setId(id);
        u.setRol(rol);
        return u;
    }

    private JwtRequestPostProcessor jwtRol(String rol) {
        return jwt().authorities(new SimpleGrantedAuthority("ROLE_" + rol));
    }

    private JwtRequestPostProcessor jwtUsuario(String correo, String rol) {
        return jwt().jwt(j -> j.claim("email", correo))
                .authorities(new SimpleGrantedAuthority("ROLE_" + rol));
    }

    private Incidencia incidenciaExistente() {
        Incidencia incidencia = new Incidencia();
        incidencia.setId(1L);
        incidencia.setTitulo("Titulo original");
        incidencia.setDescripcion("Descripcion original");
        incidencia.setEstado("PENDIENTE");
        incidencia.setUsuario(dueno);
        return incidencia;
    }

    /**
     * Replica el cuerpo que envía el frontend: sin "usuario", porque el
     * backend lo resuelve desde el JWT.
     */
    private String bodyIncidencia(String estado) {
        return "{\"titulo\":\"Titulo editado\",\"descripcion\":\"Descripcion editada\","
                + "\"estado\":\"" + estado + "\","
                + "\"infraestructura\":{\"id\":1}}";
    }

    private String bodyMantenimiento() {
        return "{\"descripcion\":\"Mantenimiento de prueba\","
                + "\"fechaInicio\":\"2026-10-09T10:00:00\",\"estado\":\"PROGRAMADO\","
                + "\"incidencia\":{\"id\":1},\"tecnico\":{\"id\":1}}";
    }

    private String bodyHistorial() {
        return "{\"incidencia\":{\"id\":1},\"estadoAnterior\":\"PENDIENTE\","
                + "\"estadoNuevo\":\"EN_PROGRESO\",\"fechaCambio\":\"2026-10-09T10:00:00\","
                + "\"usuarioQueCambio\":{\"id\":100}}";
    }

    private String bodyTecnico() {
        return "{\"nombre\":\"Tecnico\",\"apellido\":\"De Prueba\",\"especialidad\":\"Redes\","
                + "\"correo\":\"tecnicotest@x.com\",\"telefono\":\"999999999\"}";
    }

    // --- Usuarios ---

    @Test
    void usuarios_sinToken_devuelve401() throws Exception {
        mockMvc.perform(get("/api/usuarios")).andExpect(status().isUnauthorized());
    }

    @Test
    void usuarios_user_devuelve403() throws Exception {
        mockMvc.perform(get("/api/usuarios").with(jwtRol("USER")))
                .andExpect(status().isForbidden());
    }

    @Test
    void usuarios_admin_devuelve200() throws Exception {
        when(usuarioService.listarUsuarios()).thenReturn(List.of(dueno));

        mockMvc.perform(get("/api/usuarios").with(jwtRol("ADMIN")))
                .andExpect(status().isOk());
    }

    // --- Auth público ---

    @Test
    void authRefresh_sinToken_noResponde401() throws Exception {
        // Es un endpoint público: con un body vacío la validación responde 400
        // antes de llamar a Supabase. Un 401 aquí indicaría que la regla
        // permitAll de /api/auth/refresh dejó de aplicar.
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void authRecover_sinToken_noResponde401() throws Exception {
        // Público: un body vacío falla la validación (400) antes de llamar a Supabase.
        mockMvc.perform(post("/api/auth/recover")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void authResetPassword_sinToken_noResponde401() throws Exception {
        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    // --- Incidencias: propiedad + estado ---

    @Test
    void incidencia_post_sinUsuarioEnBody_devuelve201() throws Exception {
        when(incidenciaService.guardarIncidencia(any())).thenAnswer(i -> i.getArgument(0));

        mockMvc.perform(post("/api/incidencias")
                        .with(jwtUsuario(MAIL_DUENO, "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyIncidencia("ABIERTA")))
                .andExpect(status().isCreated());
    }

    @Test
    void incidencia_put_duenoCambiandoTitulo_devuelve200() throws Exception {
        when(incidenciaService.buscarIncidenciaPorId(1L)).thenReturn(incidenciaExistente());
        when(incidenciaService.actualizarIncidencia(any(), any())).thenAnswer(i -> i.getArgument(1));

        mockMvc.perform(put("/api/incidencias/1")
                        .with(jwtUsuario(MAIL_DUENO, "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyIncidencia("PENDIENTE")))
                .andExpect(status().isOk());
    }

    @Test
    void incidencia_put_duenoCambiandoEstado_devuelve403() throws Exception {
        when(incidenciaService.buscarIncidenciaPorId(1L)).thenReturn(incidenciaExistente());

        mockMvc.perform(put("/api/incidencias/1")
                        .with(jwtUsuario(MAIL_DUENO, "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyIncidencia("RESUELTO")))
                .andExpect(status().isForbidden());
    }

    @Test
    void incidencia_put_usuarioAjeno_devuelve403() throws Exception {
        when(incidenciaService.buscarIncidenciaPorId(1L)).thenReturn(incidenciaExistente());

        mockMvc.perform(put("/api/incidencias/1")
                        .with(jwtUsuario(MAIL_AJENO, "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyIncidencia("PENDIENTE")))
                .andExpect(status().isForbidden());
    }

    @Test
    void incidencia_put_tecnicoCambiandoEstado_devuelve200() throws Exception {
        when(incidenciaService.buscarIncidenciaPorId(1L)).thenReturn(incidenciaExistente());
        when(incidenciaService.actualizarIncidencia(any(), any())).thenAnswer(i -> i.getArgument(1));

        mockMvc.perform(put("/api/incidencias/1")
                        .with(jwtUsuario(MAIL_TECNICO, "TECNICO"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyIncidencia("RESUELTO")))
                .andExpect(status().isOk());
    }

    // --- Mantenimientos ---

    @Test
    void mantenimiento_post_user_devuelve403() throws Exception {
        mockMvc.perform(post("/api/mantenimientos")
                        .with(jwtRol("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyMantenimiento()))
                .andExpect(status().isForbidden());
    }

    @Test
    void mantenimiento_post_admin_devuelve201() throws Exception {
        when(mantenimientoService.guardarMantenimiento(any())).thenAnswer(i -> i.getArgument(0));

        mockMvc.perform(post("/api/mantenimientos")
                        .with(jwtRol("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyMantenimiento()))
                .andExpect(status().isCreated());
    }

    @Test
    void mantenimiento_put_tecnico_devuelve200() throws Exception {
        when(mantenimientoService.actualizarMantenimiento(any(), any())).thenAnswer(i -> i.getArgument(1));

        mockMvc.perform(put("/api/mantenimientos/1")
                        .with(jwtRol("TECNICO"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyMantenimiento()))
                .andExpect(status().isOk());
    }

    @Test
    void mantenimiento_put_user_devuelve403() throws Exception {
        mockMvc.perform(put("/api/mantenimientos/1")
                        .with(jwtRol("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyMantenimiento()))
                .andExpect(status().isForbidden());
    }

    // --- Historial de estados ---

    @Test
    void historial_post_user_devuelve403() throws Exception {
        mockMvc.perform(post("/api/historial-estados")
                        .with(jwtRol("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyHistorial()))
                .andExpect(status().isForbidden());
    }

    @Test
    void historial_post_tecnico_devuelve201() throws Exception {
        when(historialEstadoService.guardarHistorial(any())).thenAnswer(i -> i.getArgument(0));

        mockMvc.perform(post("/api/historial-estados")
                        .with(jwtUsuario(MAIL_TECNICO, "TECNICO"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyHistorial()))
                .andExpect(status().isCreated());
    }

    // --- Catalogos ---

    @Test
    void catalogoTecnico_post_user_devuelve403() throws Exception {
        mockMvc.perform(post("/api/tecnicos")
                        .with(jwtRol("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyTecnico()))
                .andExpect(status().isForbidden());
    }

    @Test
    void catalogoTecnico_post_admin_devuelve201() throws Exception {
        when(tecnicoService.guardarTecnico(any())).thenAnswer(i -> i.getArgument(0));

        mockMvc.perform(post("/api/tecnicos")
                        .with(jwtRol("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyTecnico()))
                .andExpect(status().isCreated());
    }

    // --- Paginación + respuestas de error de autenticación ---

    @Test
    void incidenciasPaginadas_sinToken_devuelve401ConMensajeJson() throws Exception {
        mockMvc.perform(get("/api/incidencias/paginado"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Authorization")));
    }

    @Test
    void incidenciasPaginadas_conToken_devuelvePaginaConMetadatos() throws Exception {
        when(incidenciaService.buscarPaginado(any(), any())).thenAnswer(i -> {
            org.springframework.data.domain.Pageable pageable = i.getArgument(1);
            return new org.springframework.data.domain.PageImpl<>(List.of(incidenciaExistente()), pageable, 25);
        });

        mockMvc.perform(get("/api/incidencias/paginado")
                        .param("page", "1").param("size", "10").param("activas", "true")
                        .with(jwtRol("USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.page.number").value(1))
                .andExpect(jsonPath("$.page.size").value(10))
                .andExpect(jsonPath("$.page.totalElements").value(25))
                .andExpect(jsonPath("$.page.totalPages").value(3));
    }

    @Test
    void incidencia_put_tecnicoCambiandoEstado_registraHistorial() throws Exception {
        when(incidenciaService.buscarIncidenciaPorId(1L)).thenReturn(incidenciaExistente());
        when(incidenciaService.actualizarIncidencia(any(), any())).thenAnswer(i -> i.getArgument(1));

        mockMvc.perform(put("/api/incidencias/1")
                        .with(jwtUsuario(MAIL_TECNICO, "TECNICO"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyIncidencia("RESUELTA")))
                .andExpect(status().isOk());

        org.mockito.Mockito.verify(historialEstadoService)
                .registrarCambio(any(), any(), org.mockito.ArgumentMatchers.eq("RESUELTA"), any());
    }

    // --- Perfil propio ---

    @Test
    void perfil_put_actualizaSoloElNombre() throws Exception {
        when(usuarioService.actualizarPerfil(any(), any())).thenAnswer(i -> {
            Usuario u = i.getArgument(0);
            u.setNombre(i.getArgument(1));
            return u;
        });

        mockMvc.perform(put("/api/auth/me")
                        .with(jwtUsuario(MAIL_DUENO, "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Ana Torres\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ana Torres"))
                .andExpect(jsonPath("$.rol").value("USER"));
    }

    @Test
    void perfil_put_nombreVacio_devuelve400() throws Exception {
        mockMvc.perform(put("/api/auth/me")
                        .with(jwtUsuario(MAIL_DUENO, "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"\"}"))
                .andExpect(status().isBadRequest());
    }
}
