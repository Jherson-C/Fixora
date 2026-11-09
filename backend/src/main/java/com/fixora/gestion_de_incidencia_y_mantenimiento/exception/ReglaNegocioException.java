package com.fixora.gestion_de_incidencia_y_mantenimiento.exception;

/**
 * Se lanza cuando una operación es válida sintácticamente pero viola una regla
 * de negocio (p. ej. cerrar un mantenimiento sin fecha de fin). Responde 422.
 */
public class ReglaNegocioException extends RuntimeException {

    public ReglaNegocioException(String message) {
        super(message);
    }
}
