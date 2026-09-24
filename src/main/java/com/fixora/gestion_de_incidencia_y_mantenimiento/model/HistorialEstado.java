package com.fixora.gestion_de_incidencia_y_mantenimiento.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Entity
@Table(name = "historial_estados")
public class HistorialEstado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "La incidencia es obligatoria")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "incidencia_id")
    private Incidencia incidencia;

    @NotBlank(message = "El estado anterior es obligatorio")
    private String estadoAnterior;

    @NotBlank(message = "El estado nuevo es obligatorio")
    private String estadoNuevo;

    @NotNull(message = "La fecha de cambio es obligatoria")
    private LocalDateTime fechaCambio;

    @NotNull(message = "El usuario que realizó el cambio es obligatorio")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_que_cambio_id")
    private Usuario usuarioQueCambio;

    public HistorialEstado() {
    }

    public HistorialEstado(Incidencia incidencia, String estadoAnterior, String estadoNuevo, 
                           LocalDateTime fechaCambio, Usuario usuarioQueCambio) {
        this.incidencia = incidencia;
        this.estadoAnterior = estadoAnterior;
        this.estadoNuevo = estadoNuevo;
        this.fechaCambio = fechaCambio;
        this.usuarioQueCambio = usuarioQueCambio;
    }

    public Long getId() { return id; }

    public Incidencia getIncidencia() { return incidencia; }
    public void setIncidencia(Incidencia incidencia) { this.incidencia = incidencia; }

    public String getEstadoAnterior() { return estadoAnterior; }
    public void setEstadoAnterior(String estadoAnterior) { this.estadoAnterior = estadoAnterior; }

    public String getEstadoNuevo() { return estadoNuevo; }
    public void setEstadoNuevo(String estadoNuevo) { this.estadoNuevo = estadoNuevo; }

    public LocalDateTime getFechaCambio() { return fechaCambio; }
    public void setFechaCambio(LocalDateTime fechaCambio) { this.fechaCambio = fechaCambio; }

    public Usuario getUsuarioQueCambio() { return usuarioQueCambio; }
    public void setUsuarioQueCambio(Usuario usuarioQueCambio) { this.usuarioQueCambio = usuarioQueCambio; }
}