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
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "incidencias")
public class Incidencia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "El título de la incidencia es obligatorio")
    @Size(max = 150, message = "El título no puede superar los 150 caracteres")
    @Column(name = "titulo", length = 150, nullable = false)
    private String titulo;

    @NotBlank(message = "La descripción de la incidencia es obligatoria")
    @Size(max = 1000, message = "La descripción no puede superar los 1000 caracteres")
    @Column(name = "descripcion", length = 1000, nullable = false)
    private String descripcion;

    @NotBlank(message = "El estado de la incidencia es obligatorio")
    @Column(name = "estado", length = 50, nullable = false)
    private String estado;

    // Lo asigna el servidor a partir del JWT (no se valida en el body).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false, foreignKey = @ForeignKey(name = "fk_incidencia_usuario"))
    private Usuario usuario;

    @NotNull(message = "La infraestructura es obligatoria")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "infraestructura_id", nullable = false, foreignKey = @ForeignKey(name = "fk_incidencia_infraestructura"))
    private Infraestructura infraestructura;

    // Relaciones bidireccionales en cascada
    @JsonIgnore
    @OneToMany(mappedBy = "incidencia", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<HistorialEstado> historiales = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "incidencia", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ComentarioIncidencia> comentarios = new ArrayList<>();

    // Sin esta relación, borrar una incidencia con órdenes fallaba por la FK de mantenimientos.
    @JsonIgnore
    @OneToMany(mappedBy = "incidencia", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Mantenimiento> mantenimientos = new ArrayList<>();

    public Incidencia() {
    }

    public Incidencia(String titulo, String descripcion, String estado,
                      Usuario usuario, Infraestructura infraestructura) {
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.estado = estado;
        this.usuario = usuario;
        this.infraestructura = infraestructura;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

    public Infraestructura getInfraestructura() { return infraestructura; }
    public void setInfraestructura(Infraestructura infraestructura) { this.infraestructura = infraestructura; }

    public List<HistorialEstado> getHistoriales() { return historiales; }
    public void setHistoriales(List<HistorialEstado> historiales) { this.historiales = historiales; }

    public List<ComentarioIncidencia> getComentarios() { return comentarios; }
    public List<Mantenimiento> getMantenimientos() { return mantenimientos; }
    public void setComentarios(List<ComentarioIncidencia> comentarios) { this.comentarios = comentarios; }
}