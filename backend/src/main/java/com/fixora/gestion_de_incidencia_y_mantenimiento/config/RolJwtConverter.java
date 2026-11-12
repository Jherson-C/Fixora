package com.fixora.gestion_de_incidencia_y_mantenimiento.config;

import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.UsuarioRepository;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class RolJwtConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UsuarioRepository usuarioRepository;
    private final RolCache rolCache;

    public RolJwtConverter(UsuarioRepository usuarioRepository, RolCache rolCache) {
        this.usuarioRepository = usuarioRepository;
        this.rolCache = rolCache;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {

        String email = jwt.getClaimAsString("email");
        List<GrantedAuthority> autoridades = new ArrayList<>();

        if (email != null && !email.isBlank()) {
            rolCache.obtener(email, correo -> usuarioRepository.findByCorreo(correo).map(u -> u.getRol()))
                    .ifPresent(rol -> autoridades.add(new SimpleGrantedAuthority("ROLE_" + rol)));
        }

        return new JwtAuthenticationToken(jwt, autoridades, jwt.getSubject());
    }
}
