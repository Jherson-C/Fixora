package com.fixora.gestion_de_incidencia_y_mantenimiento.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "mantenimientos")
public class Mantenimiento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "La descripción del mantenimiento es obligatoria")
    @Size(max = 1000, message = "La descripción no puede superar los 1000 caracteres")
    @Column(name = "descripcion", length = 1000, nullable = false)
    private String descripcion;

    // Cambiado a LocalDateTime para gestión real de base de datos
    @NotNull(message = "La fecha de inicio es obligatoria")
    @Column(name = "fecha_inicio", nullable = false)
    private LocalDateTime fechaInicio;

    @Column(name = "fecha_fin")
    private LocalDateTime fechaFin;

    @NotBlank(message = "El estado del mantenimiento es obligatorio")
    @Column(name = "estado", length = 50, nullable = false)
    private String estado;

    @Size(max = 500, message = "Las observaciones no pueden superar los 500 caracteres")
    @Column(name = "observaciones", length = 500)
    private String observaciones;

    @NotNull(message = "La incidencia es obligatoria")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "incidencia_id", nullable = false, foreignKey = @ForeignKey(name = "fk_mantenimiento_incidencia"))
    private Incidencia incidencia;

    @NotNull(message = "El técnico es obligatorio")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tecnico_id", nullable = false, foreignKey = @ForeignKey(name = "fk_mantenimiento_tecnico"))
    private Tecnico tecnico;

    // Relación bidireccional hacia los materiales consumidos
    @JsonIgnore
    @OneToMany(mappedBy = "mantenimiento", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<MaterialUsado> materialesUsados = new ArrayList<>();

    public Mantenimiento() {
    }

    public Mantenimiento(String descripcion, LocalDateTime fechaInicio, LocalDateTime fechaFin,
                         String estado, String observaciones,
                         Incidencia incidencia, Tecnico tecnico) {
        this.descripcion = descripcion;
        this.fechaInicio = fechaInicio;
        this.fechaFin = fechaFin;
        this.estado = estado;
        this.observaciones = observaciones;
        this.incidencia = incidencia;
        this.tecnico = tecnico;
    }

    public Long getId() { return id; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public LocalDateTime getFechaInicio() { return fechaInicio; }
    public void setFechaInicio(LocalDateTime fechaInicio) { this.fechaInicio = fechaInicio; }

    public LocalDateTime getFechaFin() { return fechaFin; }
    public void setFechaFin(LocalDateTime fechaFin) { this.fechaFin = fechaFin; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public String getObservaciones() { return observaciones; }
    public void setObservaciones(String observaciones) { this.observaciones = observaciones; }

    public Incidencia getIncidencia() { return incidencia; }
    public void setIncidencia(Incidencia incidencia) { this.incidencia = incidencia; }

    public Tecnico getTecnico() { return tecnico; }
    public void setTecnico(Tecnico tecnico) { this.tecnico = tecnico; }

    public List<MaterialUsado> getMaterialesUsados() { return materialesUsados; }
    public void setMaterialesUsados(List<MaterialUsado> materialesUsados) { this.materialesUsados = materialesUsados; }
}