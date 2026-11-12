package com.fixora.gestion_de_incidencia_y_mantenimiento.exception;

/**
 * Fallo al comunicarse con Supabase durante el envío del correo de
 * recuperación. No se usa para credenciales o tokens inválidos: en esos casos
 * el servicio lanza {@link IllegalArgumentException}.
 */
public class PasswordRecoveryException extends RuntimeException {

    public PasswordRecoveryException(String mensaje) {
        super(mensaje);
    }
}
