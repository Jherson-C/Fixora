package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;

/**
 * Caché corta del rol por correo. Antes, CADA petición autenticada consultaba la
 * tabla usuarios (~100 ms de ida y vuelta a Supabase) solo para resolver el rol.
 * Se invalida al cambiar el rol o eliminar al usuario.
 */
@Component
public class RolCache {

    private static final Duration TTL = Duration.ofSeconds(60);

    private record Entrada(Optional<String> rol, long venceEn) {
    }

    private final Map<String, Entrada> entradas = new ConcurrentHashMap<>();

    public Optional<String> obtener(String correo, Function<String, Optional<String>> cargar) {
        String clave = correo.toLowerCase(Locale.ROOT);
        long ahora = System.currentTimeMillis();
        Entrada entrada = entradas.get(clave);
        if (entrada == null || entrada.venceEn() < ahora) {
            entrada = new Entrada(cargar.apply(correo), ahora + TTL.toMillis());
            entradas.put(clave, entrada);
        }
        return entrada.rol();
    }

    public void invalidar(String correo) {
        if (correo != null) {
            entradas.remove(correo.toLowerCase(Locale.ROOT));
        }
    }
}
