package com.fixora.gestion_de_incidencia_y_mantenimiento.service;

import com.fixora.gestion_de_incidencia_y_mantenimiento.model.MaterialUsado;
import com.fixora.gestion_de_incidencia_y_mantenimiento.repository.MaterialUsadoRepository;
import com.fixora.gestion_de_incidencia_y_mantenimiento.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MaterialUsadoService {

    private final MaterialUsadoRepository materialRepository;

    public MaterialUsadoService(MaterialUsadoRepository materialRepository) {
        this.materialRepository = materialRepository;
    }

    public List<MaterialUsado> listarMateriales() {
        return materialRepository.findAll();
    }

    public MaterialUsado buscarMaterialPorId(Long id) {
        return materialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Material usado no encontrado con ID: " + id));
    }

    public MaterialUsado guardarMaterial(MaterialUsado material) {
        return materialRepository.save(material);
    }

    public MaterialUsado actualizarMaterial(Long id, MaterialUsado material) {
        MaterialUsado materialExistente = materialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Material usado no encontrado con ID: " + id));

        materialExistente.setMantenimiento(material.getMantenimiento());
        materialExistente.setNombreMaterial(material.getNombreMaterial());
        materialExistente.setCantidad(material.getCantidad());
        materialExistente.setCostoUnitario(material.getCostoUnitario());

        return materialRepository.save(materialExistente);
    }

    public void eliminarMaterial(Long id) {
        if (!materialRepository.existsById(id)) {
            throw new ResourceNotFoundException("Material usado no encontrado con ID: " + id);
        }
        materialRepository.deleteById(id);
    }
}