package com.fixora.gestion_de_incidencia_y_mantenimiento.exception;

/**
 * Se lanza cuando Supabase Auth rechaza las credenciales de inicio de sesión.
 */
public class CredencialesInvalidasException extends RuntimeException {

    public CredencialesInvalidasException(String mensaje) {
        super(mensaje);
    }
}
