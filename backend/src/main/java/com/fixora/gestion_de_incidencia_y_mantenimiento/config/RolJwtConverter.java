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

    public RolJwtConverter(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {

        String email = jwt.getClaimAsString("email");
        List<GrantedAuthority> autoridades = new ArrayList<>();

        if (email != null && !email.isBlank()) {
            usuarioRepository.findByCorreo(email).ifPresent(usuario ->
                    autoridades.add(new SimpleGrantedAuthority("ROLE_" + usuario.getRol())));
        }

        return new JwtAuthenticationToken(jwt, autoridades, jwt.getSubject());
    }
}
