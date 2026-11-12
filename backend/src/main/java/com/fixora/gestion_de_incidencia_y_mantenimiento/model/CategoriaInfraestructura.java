package com.fixora.gestion_de_incidencia_y_mantenimiento.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "categorias_infraestructura")
public class CategoriaInfraestructura {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "El nombre de la categoría es obligatorio")
    @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
    @Column(name = "nombre", length = 100, nullable = false, unique = true)
    private String nombre;

    @Size(max = 255, message = "La descripción no puede superar los 255 caracteres")
    @Column(name = "descripcion", length = 255)
    private String descripcion;

    @NotNull(message = "El estado activo es obligatorio")
    @Column(name = "estado_activo", nullable = false)
    private Boolean estadoActivo;

    // Relación bidireccional: Una categoría tiene muchas infraestructuras
    @JsonIgnore
    @OneToMany(mappedBy = "categoria", cascade = CascadeType.ALL)
    private List<Infraestructura> infraestructuras = new ArrayList<>();

    public CategoriaInfraestructura() {
    }

    public CategoriaInfraestructura(String nombre, String descripcion, Boolean estadoActivo) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.estadoActivo = estadoActivo;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public Boolean getEstadoActivo() {
        return estadoActivo;
    }

    public void setEstadoActivo(Boolean estadoActivo) {
        this.estadoActivo = estadoActivo;
    }

    public List<Infraestructura> getInfraestructuras() {
        return infraestructuras;
    }

    public void setInfraestructuras(List<Infraestructura> infraestructuras) {
        this.infraestructuras = infraestructuras;
    }
}