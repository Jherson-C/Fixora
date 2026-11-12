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
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tecnicos")
public class Tecnico {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "El nombre del técnico es obligatorio")
    @Size(max = 100, message = "El nombre no puede superar los 100 caracteres") // 👈 Agregado
    @Column(name = "nombre", length = 100, nullable = false)
    private String nombre;

    @NotBlank(message = "El apellido del técnico es obligatorio")
    @Size(max = 100, message = "El apellido no puede superar los 100 caracteres") // 👈 Agregado
    @Column(name = "apellido", length = 100, nullable = false)
    private String apellido;

    @NotBlank(message = "La especialidad del técnico es obligatoria")
    @Size(max = 100, message = "La especialidad no puede superar los 100 caracteres")
    @Column(name = "especialidad", length = 100, nullable = false)
    private String especialidad;

    @NotBlank(message = "El correo del técnico es obligatorio")
    @Email(message = "El correo del técnico debe tener un formato válido")
    @Column(name = "correo", length = 150, nullable = false, unique = true)
    private String correo;

    @NotBlank(message = "El teléfono del técnico es obligatorio")
    @Pattern(regexp = "\\d{9}", message = "El teléfono debe contener exactamente 9 dígitos")
    @Column(name = "telefono", length = 9, nullable = false)
    private String telefono;

    @JsonIgnore
    @OneToMany(mappedBy = "tecnico", cascade = CascadeType.ALL)
    private List<Mantenimiento> mantenimientosAsignados = new ArrayList<>();

    public Tecnico() {
    }

    public Tecnico(String nombre, String apellido, String especialidad, String correo, String telefono) {
        this.nombre = nombre;
        this.apellido = apellido;
        this.especialidad = especialidad;
        this.correo = correo;
        this.telefono = telefono;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getApellido() { return apellido; }
    public void setApellido(String apellido) { this.apellido = apellido; }

    public String getEspecialidad() { return especialidad; }
    public void setEspecialidad(String especialidad) { this.especialidad = especialidad; }

    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }

    public String getTelefono() { return telefono; }
    public void setTelefono(String telefono) { this.telefono = telefono; }

    public List<Mantenimiento> getMantenimientosAsignados() { return mantenimientosAsignados; }
    public void setMantenimientosAsignados(List<Mantenimiento> mantenimientosAsignados) { this.mantenimientosAsignados = mantenimientosAsignados; }
}