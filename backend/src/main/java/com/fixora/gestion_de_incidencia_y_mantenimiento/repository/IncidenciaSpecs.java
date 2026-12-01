package com.fixora.gestion_de_incidencia_y_mantenimiento.repository;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Incidencia;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Infraestructura;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Mantenimiento;
import com.fixora.gestion_de_incidencia_y_mantenimiento.model.Usuario;
import com.fixora.gestion_de_incidencia_y_mantenimiento.util.Estados;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;

/**
 * Filtros combinables para el listado paginado de incidencias.
 * Cada método devuelve null cuando el filtro no aplica, y Specification.allOf lo ignora.
 */
public final class IncidenciaSpecs {

    private IncidenciaSpecs() {
    }

    /** Texto libre: código (INC-0012 o 12), título, descripción, activo o reportante. */
    public static Specification<Incidencia> texto(String q) {
        if (q == null || q.isBlank()) {
            return null;
        }
        String texto = q.trim().toLowerCase(Locale.ROOT);
        String patron = "%" + texto + "%";
        Long id = extraerId(texto);
        return (root, query, cb) -> {
            Join<Incidencia, Infraestructura> infra = root.join("infraestructura", JoinType.LEFT);
            Join<Incidencia, Usuario> usuario = root.join("usuario", JoinType.LEFT);
            var condiciones = cb.or(
                    cb.like(cb.lower(root.<String>get("titulo")), patron),
                    cb.like(cb.lower(root.<String>get("descripcion")), patron),
                    cb.like(cb.lower(infra.<String>get("nombre")), patron),
                    cb.like(cb.lower(usuario.<String>get("nombre")), patron));
            return id == null ? condiciones : cb.or(condiciones, cb.equal(root.get("id"), id));
        };
    }

    public static Specification<Incidencia> estado(String estado) {
        if (estado == null || estado.isBlank()) {
            return null;
        }
        String valor = Estados.normalizar(estado);
        return (root, query, cb) -> cb.equal(cb.upper(root.<String>get("estado")), valor);
    }

    /** Solo incidencias que siguen requiriendo atención. */
    public static Specification<Incidencia> soloActivas(Boolean activas) {
        if (!Boolean.TRUE.equals(activas)) {
            return null;
        }
        return (root, query, cb) -> cb.not(cb.upper(root.<String>get("estado")).in(Estados.INCIDENCIA_CERRADOS));
    }

    public static Specification<Incidencia> categoria(Long categoriaId) {
        if (categoriaId == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(root.get("infraestructura").get("categoria").get("id"), categoriaId);
    }

    public static Specification<Incidencia> infraestructura(Long infraestructuraId) {
        if (infraestructuraId == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(root.get("infraestructura").get("id"), infraestructuraId);
    }

    /** Incidencias reportadas por un usuario ("Mis incidencias"). */
    public static Specification<Incidencia> reportadaPor(Long usuarioId) {
        if (usuarioId == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(root.get("usuario").get("id"), usuarioId);
    }

    /** "con": tiene al menos un mantenimiento no cancelado; "sin": no tiene ninguno. */
    public static Specification<Incidencia> asignacion(String asignacion) {
        if (asignacion == null || asignacion.isBlank()) {
            return null;
        }
        boolean conTecnico = "con".equalsIgnoreCase(asignacion.trim());
        return (root, query, cb) -> {
            Subquery<Long> sub = query.subquery(Long.class);
            var m = sub.from(Mantenimiento.class);
            // Una orden CANCELADA no cuenta como técnico asignado.
            sub.select(m.get("id")).where(cb.equal(m.get("incidencia"), root),
                    cb.notEqual(cb.upper(m.<String>get("estado")), "CANCELADO"));
            return conTecnico ? cb.exists(sub) : cb.not(cb.exists(sub));
        };
    }

    private static Long extraerId(String texto) {
        String digitos = texto.replaceFirst("^inc-?", "");
        if (!digitos.isEmpty() && digitos.chars().allMatch(Character::isDigit) && digitos.length() < 12) {
            return Long.parseLong(digitos);
        }
        return null;
    }
}
