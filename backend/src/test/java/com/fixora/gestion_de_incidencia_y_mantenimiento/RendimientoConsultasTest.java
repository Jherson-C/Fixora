package com.fixora.gestion_de_incidencia_y_mantenimiento;

import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/**
 * Evita la regresión del problema N+1: cada listado (incluida la serialización a
 * JSON de sus relaciones) debe resolverse con un número fijo de consultas SQL,
 * sin importar cuántas filas haya. Usa la base de datos real del proyecto.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
class RendimientoConsultasTest {

    /** Máximo de sentencias SQL por listado (consulta principal + lotes). */
    private static final long MAX_SENTENCIAS = 4;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EntityManagerFactory emf;

    private Statistics estadisticas;

    @BeforeEach
    void setUp() {
        estadisticas = emf.unwrap(SessionFactory.class).getStatistics();
        estadisticas.setStatisticsEnabled(true);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/api/incidencias",
            "/api/incidencias/paginado?size=50",
            "/api/incidencias/paginado?activas=true&q=inc&asignacion=sin&sort=titulo,asc",
            "/api/infraestructuras",
            "/api/mantenimientos",
            "/api/materiales-usados",
            "/api/comentarios-incidencia",
            "/api/historial-estados",
            "/api/tecnicos",
            "/api/categorias-infraestructura",
    })
    void listado_usaPocasConsultasSql(String url) throws Exception {
        estadisticas.clear();
        long inicio = System.nanoTime();

        var respuesta = mockMvc.perform(get(url).with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andReturn().getResponse();
        assertThat(respuesta.getStatus()).as("%s -> %s", url, respuesta.getContentAsString()).isEqualTo(200);

        long ms = (System.nanoTime() - inicio) / 1_000_000;
        long sentencias = estadisticas.getPrepareStatementCount();
        System.out.printf("[RENDIMIENTO] %-40s %3d consultas SQL  %5d ms%n", url, sentencias, ms);

        assertThat(sentencias).as("consultas SQL de %s", url).isLessThanOrEqualTo(MAX_SENTENCIAS);
    }
}
