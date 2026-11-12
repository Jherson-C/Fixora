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
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
    @Column(name = "nombre", length = 150, nullable = false)
    private String nombre;

    @NotBlank(message = "El correo es obligatorio")
    @Email(message = "El correo debe tener un formato válido")
    @Column(name = "correo", length = 150, nullable = false, unique = true)
    private String correo;

    @Column(name = "rol", length = 20)
    private String rol;

    @JsonIgnore
    @OneToMany(mappedBy = "usuario", cascade = CascadeType.ALL)
    private List<Incidencia> incidenciasReportadas = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "autor", cascade = CascadeType.ALL)
    private List<ComentarioIncidencia> comentariosEscritos = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "usuarioQueCambio", cascade = CascadeType.ALL)
    private List<HistorialEstado> cambiosDeEstado = new ArrayList<>();

    public Usuario() {
    }

    public Usuario(String nombre, String correo) {
        this.nombre = nombre;
        this.correo = correo;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }

    public String getRol() { return rol == null ? "USER" : rol; }
    public void setRol(String rol) { this.rol = rol; }

    public List<Incidencia> getIncidenciasReportadas() { return incidenciasReportadas; }
    public void setIncidenciasReportadas(List<Incidencia> incidenciasReportadas) { this.incidenciasReportadas = incidenciasReportadas; }

    public List<ComentarioIncidencia> getComentariosEscritos() { return comentariosEscritos; }
    public void setComentariosEscritos(List<ComentarioIncidencia> comentariosEscritos) { this.comentariosEscritos = comentariosEscritos; }

    public List<HistorialEstado> getCambiosDeEstado() { return cambiosDeEstado; }
    public void setCambiosDeEstado(List<HistorialEstado> cambiosDeEstado) { this.cambiosDeEstado = cambiosDeEstado; }
}