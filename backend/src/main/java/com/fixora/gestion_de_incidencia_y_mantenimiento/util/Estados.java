package com.fixora.gestion_de_incidencia_y_mantenimiento.util;

import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ReglaNegocioException;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Catálogo de estados admitidos. La columna "estado" es varchar libre en la BD,
 * así que el backend es quien garantiza que solo se guarden valores conocidos.
 * Debe coincidir con frontend/src/app/core/util/constantes.ts.
 */
public final class Estados {

    public static final List<String> INCIDENCIA =
            List.of("ABIERTA", "EN_PROGRESO", "PENDIENTE", "RESUELTA", "CERRADA");

    /** Incidencias que ya no requieren atención (incluye valores heredados). */
    public static final Set<String> INCIDENCIA_CERRADOS =
            Set.of("RESUELTA", "CERRADA", "RESUELTO", "CERRADO");

    public static final List<String> MANTENIMIENTO =
            List.of("PROGRAMADO", "EN_EJECUCION", "COMPLETADO", "CANCELADO");

    /** Mantenimientos que ocupan al técnico (EN_PROGRESO es un valor heredado). */
    public static final Set<String> MANTENIMIENTO_ACTIVOS =
            Set.of("PROGRAMADO", "EN_EJECUCION", "EN_PROGRESO");

    public static final List<String> INFRAESTRUCTURA =
            List.of("ACTIVO", "MANTENIMIENTO", "CRITICO", "INACTIVO");

    private Estados() {
    }

    public static String normalizar(String estado) {
        return estado == null ? null : estado.trim().toUpperCase(Locale.ROOT);
    }

    /** Lanza 422 si el estado no pertenece al catálogo indicado. */
    public static String validar(String estado, List<String> permitidos, String entidad) {
        String valor = normalizar(estado);
        if (valor == null || !permitidos.contains(valor)) {
            throw new ReglaNegocioException("Estado de " + entidad + " no válido: '" + estado
                    + "'. Valores permitidos: " + String.join(", ", permitidos));
        }
        return valor;
    }
}
