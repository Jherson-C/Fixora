package com.fixora.gestion_de_incidencia_y_mantenimiento.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

@Entity
@Table(name = "materiales_usados")
public class MaterialUsado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "El mantenimiento es obligatorio")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mantenimiento_id")
    private Mantenimiento mantenimiento;

    @NotBlank(message = "El nombre del material es obligatorio")
    @Size(max = 150, message = "El nombre del material no puede superar los 150 caracteres")
    private String nombreMaterial;

    @NotNull(message = "La cantidad es obligatoria")
    @Min(value = 1, message = "La cantidad mínima debe ser 1")
    private Integer cantidad;

    private BigDecimal costoUnitario;

    public MaterialUsado() {
    }

    public MaterialUsado(Mantenimiento mantenimiento, String nombreMaterial, Integer cantidad, BigDecimal costoUnitario) {
        this.mantenimiento = mantenimiento;
        this.nombreMaterial = nombreMaterial;
        this.cantidad = cantidad;
        this.costoUnitario = costoUnitario;
    }

    public Long getId() { return id; }

    public Mantenimiento getMantenimiento() { return mantenimiento; }
    public void setMantenimiento(Mantenimiento mantenimiento) { this.mantenimiento = mantenimiento; }

    public String getNombreMaterial() { return nombreMaterial; }
    public void setNombreMaterial(String nombreMaterial) { this.nombreMaterial = nombreMaterial; }

    public Integer getCantidad() { return cantidad; }
    public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }

    public BigDecimal getCostoUnitario() { return costoUnitario; }
    public void setCostoUnitario(BigDecimal costoUnitario) { this.costoUnitario = costoUnitario; }
}