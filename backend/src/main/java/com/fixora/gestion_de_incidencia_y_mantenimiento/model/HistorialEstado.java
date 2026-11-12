package com.fixora.gestion_de_incidencia_y_mantenimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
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
    @JoinColumn(name = "incidencia_id", nullable = false, foreignKey = @ForeignKey(name = "fk_historial_incidencia"))
    private Incidencia incidencia;

    @NotBlank(message = "El estado anterior es obligatorio")
    @Column(name = "estado_anterior", length = 50, nullable = false)
    private String estadoAnterior;

    @NotBlank(message = "El estado nuevo es obligatorio")
    @Column(name = "estado_nuevo", length = 50, nullable = false)
    private String estadoNuevo;

    @Column(name = "fecha_cambio", nullable = false)
    private LocalDateTime fechaCambio;

    @PrePersist
    void alCrear() {
        if (fechaCambio == null) {
            fechaCambio = LocalDateTime.now();
        }
    }

    // Lo asigna el servidor a partir del JWT (no se valida en el body).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_que_cambio_id", nullable = false, foreignKey = @ForeignKey(name = "fk_historial_usuario"))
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

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Incidencia getIncidencia() {
        return incidencia;
    }

    public void setIncidencia(Incidencia incidencia) {
        this.incidencia = incidencia;
    }

    public String getEstadoAnterior() {
        return estadoAnterior;
    }

    public void setEstadoAnterior(String estadoAnterior) {
        this.estadoAnterior = estadoAnterior;
    }

    public String getEstadoNuevo() {
        return estadoNuevo;
    }

    public void setEstadoNuevo(String estadoNuevo) {
        this.estadoNuevo = estadoNuevo;
    }

    public LocalDateTime getFechaCambio() {
        return fechaCambio;
    }

    public void setFechaCambio(LocalDateTime fechaCambio) {
        this.fechaCambio = fechaCambio;
    }

    public Usuario getUsuarioQueCambio() {
        return usuarioQueCambio;
    }

    public void setUsuarioQueCambio(Usuario usuarioQueCambio) {
        this.usuarioQueCambio = usuarioQueCambio;
    }
}