package com.fixora.gestion_de_incidencia_y_mantenimiento.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}

