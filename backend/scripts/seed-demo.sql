-- ============================================================
-- FIXORA · Datos de demostración (campus universitario)
-- ============================================================
--
-- QUÉ HACE
--   Vacía TODAS las tablas de negocio y la tabla `usuarios`, reinicia los
--   IDs (INC-0001, MNT-0001, ...) y carga un escenario coherente:
--   8 categorías, 16 infraestructuras, 6 técnicos, 14 usuarios,
--   20 incidencias, 15 órdenes de mantenimiento, materiales, comentarios
--   e historial de estados. No toca Supabase Auth.
--
-- CUENTAS
--   Cada fila de `usuarios` solo sirve para iniciar sesión si existe un
--   usuario con el mismo correo en Supabase Auth (Dashboard > Authentication
--   > Users > Add user, con "Auto Confirm User").
--
-- EJECUCIÓN
--   Supabase Dashboard > SQL Editor > pega este archivo y ejecuta.
--   ⚠ Borra los datos actuales sin posibilidad de deshacer.
-- ============================================================

BEGIN;

TRUNCATE materiales_usados, mantenimientos, comentarios_incidencia, historial_estados,
         incidencias, infraestructuras, categorias_infraestructura, tecnicos, usuarios
         RESTART IDENTITY CASCADE;

-- ---------- Usuarios (id por orden de inserción) ----------
INSERT INTO usuarios (nombre, correo, rol) VALUES
  ('Administrador Fixora',    'admin123@correo.com',      'ADMIN'),   -- 1
  ('Rosa Quispe Huamán',      'rquispe@fixora.edu.pe',    'ADMIN'),   -- 2  jefa de Servicios Generales
  ('Carlos Mendoza Rivas',    'cmendoza@fixora.edu.pe',   'TECNICO'), -- 3
  ('Roberto Salinas Paredes', 'rsalinas@fixora.edu.pe',   'TECNICO'), -- 4
  ('Julio Ccahuana Flores',   'jccahuana@fixora.edu.pe',  'TECNICO'), -- 5
  ('Marcos Díaz Chávez',      'mdiaz@fixora.edu.pe',      'TECNICO'), -- 6
  ('Fernando Ríos Medina',    'frios@fixora.edu.pe',      'TECNICO'), -- 7
  ('Lucía Torres Valdivia',   'ltorres@fixora.edu.pe',    'TECNICO'), -- 8
  ('Ana Soto Gamarra',        'asoto@fixora.edu.pe',      'USER'),    -- 9  docente
  ('Luis Ramírez Cárdenas',   'lramirez@fixora.edu.pe',   'USER'),    -- 10 estudiante
  ('María Gómez Salazar',     'mgomez@fixora.edu.pe',     'USER'),    -- 11 secretaria académica
  ('Jorge Luna Herrera',      'jluna@fixora.edu.pe',      'USER'),    -- 12 docente
  ('Elena Huerta Aguilar',    'ehuerta@fixora.edu.pe',    'USER'),    -- 13 bibliotecaria
  ('Diego Vargas Ramos',      'dvargas@fixora.edu.pe',    'USER');    -- 14 estudiante

-- ---------- Técnicos (ficha enlazada al usuario por correo) ----------
INSERT INTO tecnicos (nombre, apellido, especialidad, correo, telefono) VALUES
  ('Carlos',   'Mendoza Rivas',   'Soporte TI',                  'cmendoza@fixora.edu.pe',  '987412305'), -- 1
  ('Roberto',  'Salinas Paredes', 'Redes y telecomunicaciones',  'rsalinas@fixora.edu.pe',  '986230418'), -- 2
  ('Julio',    'Ccahuana Flores', 'Electricidad',                'jccahuana@fixora.edu.pe', '975118642'), -- 3
  ('Marcos',   'Díaz Chávez',     'Gasfitería',                  'mdiaz@fixora.edu.pe',     '964527190'), -- 4
  ('Fernando', 'Ríos Medina',     'Carpintería y mobiliario',    'frios@fixora.edu.pe',     '953860274'), -- 5
  ('Lucía',    'Torres Valdivia', 'Climatización',               'ltorres@fixora.edu.pe',   '942371856'); -- 6

-- ---------- Categorías ----------
INSERT INTO categorias_infraestructura (nombre, descripcion, estado_activo) VALUES
  ('Aulas',                      'Aulas teóricas y salones de clase',                         true),  -- 1
  ('Laboratorios de Cómputo',    'Salas con estaciones de trabajo y software especializado',  true),  -- 2
  ('Oficinas Administrativas',   'Áreas de atención y gestión académica',                     true),  -- 3
  ('Centro de Datos',            'Servidores, almacenamiento y respaldo de energía',          true),  -- 4
  ('Redes y Telecomunicaciones', 'Switches, puntos de acceso Wi-Fi y cableado estructurado',  true),  -- 5
  ('Biblioteca',                 'Salas de lectura, cubículos y equipos de préstamo',         true),  -- 6
  ('Servicios Generales',        'Servicios higiénicos, iluminación y áreas comunes',         true),  -- 7
  ('Cafetería',                  'Concesión suspendida temporalmente',                        false); -- 8

-- ---------- Infraestructuras ----------
INSERT INTO infraestructuras (nombre, ubicacion, descripcion, estado, categoria_id) VALUES
  ('Aula A-101',                      'Pabellón A - Piso 1',                'Aula para 40 estudiantes con proyector y ecran',            'ACTIVO',        1), -- 1
  ('Aula A-205',                      'Pabellón A - Piso 2',                'Aula con pizarra interactiva',                              'MANTENIMIENTO', 1), -- 2
  ('Aula B-302',                      'Pabellón B - Piso 3',                'Aula para 35 estudiantes',                                  'ACTIVO',        1), -- 3
  ('Laboratorio de Cómputo L-01',     'Pabellón C - Piso 1',                '30 PCs con software de desarrollo',                         'ACTIVO',        2), -- 4
  ('Laboratorio de Cómputo L-03',     'Pabellón C - Piso 2',                '25 PCs para diseño gráfico',                                'CRITICO',       2), -- 5
  ('Laboratorio de Redes Cisco',      'Pabellón C - Piso 3',                'Racks con routers y switches para prácticas',               'ACTIVO',        2), -- 6
  ('Oficina de Registros Académicos', 'Edificio Administrativo - Piso 1',   'Atención de matrícula y certificados',                      'ACTIVO',        3), -- 7
  ('Oficina de Tesorería',            'Edificio Administrativo - Piso 1',   'Caja y pagos de pensiones',                                 'ACTIVO',        3), -- 8
  ('Sala de Servidores',              'Edificio Administrativo - Sótano',   'Racks de servidores y aire acondicionado de precisión',     'MANTENIMIENTO', 4), -- 9
  ('UPS del Centro de Datos',         'Edificio Administrativo - Sótano',   'UPS de 10 kVA y tablero eléctrico dedicado',                'ACTIVO',        4), -- 10
  ('Switch core del campus',          'Edificio Administrativo - Sótano',   'Switch de capa 3 que enlaza todos los pabellones',          'ACTIVO',        5), -- 11
  ('Red Wi-Fi Pabellón B',            'Pabellón B',                         '6 puntos de acceso distribuidos en 3 pisos',                'CRITICO',       5), -- 12
  ('Sala de lectura general',         'Biblioteca Central - Piso 1',        '120 puestos de lectura',                                    'ACTIVO',        6), -- 13
  ('Cubículos de estudio grupal',     'Biblioteca Central - Piso 2',        '8 cubículos con pizarra y casilleros',                      'ACTIVO',        6), -- 14
  ('Servicios higiénicos Pabellón A', 'Pabellón A - Piso 1',                'Servicios higiénicos de estudiantes',                       'ACTIVO',        7), -- 15
  ('Iluminación del estacionamiento', 'Exteriores - Estacionamiento',       'Postes fuera de servicio hasta el cambio a luminarias LED', 'INACTIVO',      7); -- 16

-- ---------- Incidencias ----------
INSERT INTO incidencias (titulo, descripcion, estado, infraestructura_id, usuario_id) VALUES
  ('Proyector no enciende',                    'El proyector muestra la luz de lámpara en rojo y se apaga a los pocos segundos. Afecta las clases del turno mañana.', 'RESUELTA',    1,  9),  -- 1
  ('PCs sin acceso a internet',                'Las filas 3 y 4 del laboratorio (PC-13 a PC-24) no obtienen dirección IP desde esta mañana.',                        'CERRADA',     4,  12), -- 2
  ('Fuga de agua en lavatorio',                'El lavatorio del fondo gotea de forma constante y el piso queda mojado.',                                             'CERRADA',     15, 10), -- 3
  ('Alarma de temperatura en sala de servidores','El aire de precisión marca 29 °C y activa la alarma de alta temperatura en el rack 2.',                             'EN_PROGRESO', 9,  2),  -- 4
  ('Pizarra interactiva no responde al tacto', 'La pizarra enciende pero no reconoce el lápiz ni el toque; solo funciona como pantalla.',                              'EN_PROGRESO', 2,  12), -- 5
  ('Monitores con parpadeo',                   'Seis monitores de la fila 2 parpadean y se apagan. Se sospecha de la regleta o del tomacorriente.',                    'EN_PROGRESO', 5,  14), -- 6
  ('Cortes de Wi-Fi en el Pabellón B',         'La señal se cae cada 10 a 15 minutos en los pisos 2 y 3; los estudiantes no pueden rendir exámenes en línea.',         'EN_PROGRESO', 12, 10), -- 7
  ('Silla ergonómica rota',                    'La silla del módulo de atención 2 no mantiene la altura; el pistón está dañado.',                                     'PENDIENTE',   7,  11), -- 8
  ('Impresora atasca el papel',                'La impresora de caja atasca cada dos o tres hojas y no permite imprimir comprobantes.',                                'RESUELTA',    8,  11), -- 9
  ('Luminaria parpadeante',                    'Dos fluorescentes de la zona de mesas parpadean y molestan la lectura.',                                              'RESUELTA',    13, 13), -- 10
  ('Cerradura de cubículo dañada',             'La cerradura del cubículo 4 no gira; los estudiantes no pueden cerrarlo.',                                            'ABIERTA',     14, 13), -- 11
  ('Tomacorriente quemado',                    'El tomacorriente junto al escritorio docente está ennegrecido y huele a quemado.',                                    'ABIERTA',     3,  9),  -- 12
  ('Software de diseño sin licencia',          'Adobe Illustrator muestra "licencia vencida" en todas las PCs del laboratorio.',                                      'ABIERTA',     5,  14), -- 13
  ('Puerto del switch core con errores',       'El puerto 24 (enlace al Pabellón C) registra errores CRC y pérdidas de paquetes intermitentes.',                     'PENDIENTE',   11, 2),  -- 14
  ('Postes de iluminación apagados',           'Cuatro postes del estacionamiento están apagados; la zona queda a oscuras desde las 6 p. m.',                         'PENDIENTE',   16, 12), -- 15
  ('Batería de UPS con alerta',                'La UPS indica "replace battery" y la autonomía bajó a 3 minutos.',                                                     'RESUELTA',    10, 1),  -- 16
  ('Router del laboratorio no arranca',        'El router 2 del rack B se queda en el modo ROMMON y no carga el sistema.',                                            'CERRADA',     6,  12), -- 17
  ('Ventilador de techo con ruido',            'El ventilador central hace un ruido metálico fuerte a velocidad alta.',                                               'ABIERTA',     1,  9),  -- 18
  ('Proyector desenfocado',                    'La imagen del proyector sale borrosa en la esquina derecha y no mejora con el enfoque.',                              'ABIERTA',     4,  12), -- 19
  ('Puerta de emergencia no cierra',           'La puerta de emergencia queda entreabierta; el brazo hidráulico está suelto.',                                        'EN_PROGRESO', 13, 13); -- 20

-- ---------- Órdenes de mantenimiento ----------
INSERT INTO mantenimientos (descripcion, estado, fecha_inicio, fecha_fin, observaciones, incidencia_id, tecnico_id) VALUES
  ('Cambio de lámpara del proyector y limpieza de filtros',                'COMPLETADO',   '2026-10-06 09:00', '2026-10-06 10:30', 'Se recomienda limpiar los filtros cada 3 meses.',                    1,  1), -- 1
  ('Revisión del switch de acceso y reconfiguración de VLAN',              'COMPLETADO',   '2026-10-09 08:30', '2026-10-09 11:00', 'El puerto troncal quedó mal configurado tras una actualización.',     2,  2), -- 2
  ('Cambio de llave y empaquetaduras del lavatorio',                       'COMPLETADO',   '2026-10-14 15:00', '2026-10-14 16:00', NULL,                                                                  3,  4), -- 3
  ('Diagnóstico del router en ROMMON',                                     'CANCELADO',    '2026-10-20 10:00', NULL,               'El equipo estaba en garantía; el proveedor lo reemplazó.',            17, 2), -- 4
  ('Configuración del router de reemplazo',                                'COMPLETADO',   '2026-10-27 14:00', '2026-10-27 16:30', 'Se restauró la configuración desde el respaldo.',                     17, 2), -- 5
  ('Limpieza de rodillos y cambio del kit de alimentación',                'COMPLETADO',   '2026-11-05 10:00', '2026-11-05 11:15', NULL,                                                                  9,  1), -- 6
  ('Reemplazo de fluorescentes por tubos LED',                             'COMPLETADO',   '2026-11-10 08:00', '2026-11-10 09:30', NULL,                                                                  10, 3), -- 7
  ('Reemplazo del banco de baterías de la UPS',                            'COMPLETADO',   '2026-11-18 07:00', '2026-11-18 10:00', 'Prueba de autonomía: 22 minutos con la carga actual.',                16, 3), -- 8
  ('Revisión del compresor y recarga de refrigerante del aire de precisión','EN_EJECUCION','2026-11-28 09:00', NULL,               'Se instaló un aire portátil de respaldo mientras dura la reparación.', 4,  6), -- 9
  ('Recalibración y actualización de drivers de la pizarra',               'PROGRAMADO',   '2026-12-03 08:00', '2026-12-03 10:00', NULL,                                                                  5,  1), -- 10
  ('Revisión del circuito de la fila 2 y cambio de regletas',              'EN_EJECUCION', '2026-12-01 14:00', NULL,               NULL,                                                                  6,  3), -- 11
  ('Reubicación de puntos de acceso y cambio de canales',                  'EN_EJECUCION', '2026-11-30 09:00', NULL,               'Se encontró interferencia entre dos puntos de acceso en el mismo canal.', 7,  2), -- 12
  ('Cambio del pistón a gas de la silla',                                  'EN_EJECUCION', '2026-11-25 10:00', NULL,               'Repuesto pedido al proveedor; llega el 9 de diciembre.',              8,  5), -- 13
  ('Ajuste de bisagras y cambio del brazo hidráulico',                     'PROGRAMADO',   '2026-12-04 15:00', '2026-12-04 17:00', NULL,                                                                  20, 5), -- 14
  ('Reemplazo del módulo SFP del puerto 24',                               'PROGRAMADO',   '2026-12-05 22:00', '2026-12-05 23:30', 'Se hará fuera del horario de clases.',                                14, 2); -- 15

-- ---------- Materiales usados ----------
INSERT INTO materiales_usados (nombre_material, cantidad, costo_unitario, mantenimiento_id) VALUES
  ('Lámpara para proyector Epson ELPLP96',  1, 285.00, 1),
  ('Patch cord UTP Cat6 de 1 m',           6,   8.50, 2),
  ('Llave de lavatorio cromada',           1,  65.00, 3),
  ('Kit de empaquetaduras',                1,  12.00, 3),
  ('Cable de consola RJ45 a DB9',          1,  25.00, 5),
  ('Kit de rodillos de alimentación',      1, 120.00, 6),
  ('Tubo LED T8 de 18 W',                  4,  14.50, 7),
  ('Batería sellada 12 V 9 Ah',            8,  95.00, 8),
  ('Refrigerante R-410A (kg)',             3,  48.00, 9),
  ('Filtro para aire de precisión',        2,  35.00, 9),
  ('Regleta de 6 tomas con supresor',      3,  45.00, 11),
  ('Patch cord UTP Cat6 de 3 m',           4,  12.00, 12);

-- ---------- Comentarios ----------
INSERT INTO comentarios_incidencia (contenido_texto, fecha_creacion, autor_id, incidencia_id) VALUES
  ('Hoy tuve que dictar sin proyector. ¿Hay uno de reemplazo?',                                         '2026-10-05 08:20', 9,  1),
  ('Mañana a primera hora cambiamos la lámpara. Mientras tanto pueden pedir un proyector portátil en Soporte.', '2026-10-05 11:10', 3,  1),
  ('Ya funciona perfecto, gracias.',                                                                     '2026-10-06 12:00', 9,  1),
  ('Confirmo que ya hay internet en todas las PCs.',                                                     '2026-10-09 12:00', 12, 2),
  ('Dos de los cuatro postes tienen el cableado dañado. Se espera la compra de luminarias LED.',         '2026-11-20 10:05', 2,  15),
  ('El pistón no tiene stock local; el proveedor lo entrega el 9 de diciembre.',                         '2026-11-26 09:15', 7,  8),
  ('Hoy se cayó la red durante el examen de Cálculo II.',                                                '2026-11-27 10:05', 10, 7),
  ('El compresor arranca pero no enfría lo suficiente; se pidió refrigerante.',                          '2026-11-28 12:30', 8,  4),
  ('Prioridad alta: coordinar con TI para apagar servidores no críticos si la temperatura pasa de 30 °C.','2026-11-28 13:00', 2,  4),
  ('El cambio se programó para el viernes en la noche para no afectar las clases.',                     '2026-11-29 17:00', 4,  14),
  ('Encontramos interferencia entre dos puntos de acceso. Los estamos reubicando.',                      '2026-11-30 16:40', 4,  7),
  ('Hoy fallaron dos monitores más.',                                                                    '2026-12-01 09:00', 14, 6),
  ('Los estudiantes no pueden cerrar el cubículo para dejar sus cosas.',                                 '2026-12-01 15:20', 13, 11);

-- ---------- Historial de estados ----------
INSERT INTO historial_estados (estado_anterior, estado_nuevo, fecha_cambio, incidencia_id, usuario_que_cambio_id) VALUES
  ('ABIERTA',     'EN_PROGRESO', '2026-10-05 11:05', 1,  2),
  ('EN_PROGRESO', 'RESUELTA',    '2026-10-06 10:35', 1,  3),
  ('ABIERTA',     'EN_PROGRESO', '2026-10-09 08:15', 2,  2),
  ('EN_PROGRESO', 'RESUELTA',    '2026-10-09 11:05', 2,  4),
  ('RESUELTA',    'CERRADA',     '2026-10-10 09:00', 2,  2),
  ('ABIERTA',     'EN_PROGRESO', '2026-10-14 09:30', 3,  2),
  ('EN_PROGRESO', 'RESUELTA',    '2026-10-14 16:10', 3,  6),
  ('RESUELTA',    'CERRADA',     '2026-10-15 08:30', 3,  1),
  ('ABIERTA',     'EN_PROGRESO', '2026-10-20 09:00', 17, 2),
  ('EN_PROGRESO', 'PENDIENTE',   '2026-10-20 12:00', 17, 4),
  ('PENDIENTE',   'EN_PROGRESO', '2026-10-27 13:30', 17, 2),
  ('EN_PROGRESO', 'RESUELTA',    '2026-10-27 16:40', 17, 4),
  ('RESUELTA',    'CERRADA',     '2026-10-28 08:00', 17, 2),
  ('ABIERTA',     'EN_PROGRESO', '2026-11-05 08:30', 9,  1),
  ('EN_PROGRESO', 'RESUELTA',    '2026-11-05 11:20', 9,  3),
  ('ABIERTA',     'EN_PROGRESO', '2026-11-09 15:00', 10, 2),
  ('EN_PROGRESO', 'RESUELTA',    '2026-11-10 09:40', 10, 5),
  ('ABIERTA',     'EN_PROGRESO', '2026-11-17 16:00', 16, 1),
  ('EN_PROGRESO', 'RESUELTA',    '2026-11-18 10:10', 16, 5),
  ('ABIERTA',     'PENDIENTE',   '2026-11-20 10:00', 15, 2),
  ('ABIERTA',     'EN_PROGRESO', '2026-11-25 09:00', 8,  2),
  ('EN_PROGRESO', 'PENDIENTE',   '2026-11-26 09:20', 8,  7),
  ('ABIERTA',     'EN_PROGRESO', '2026-11-27 11:00', 7,  2),
  ('ABIERTA',     'EN_PROGRESO', '2026-11-28 08:40', 4,  2),
  ('ABIERTA',     'EN_PROGRESO', '2026-11-29 10:00', 14, 2),
  ('EN_PROGRESO', 'PENDIENTE',   '2026-11-29 17:05', 14, 4),
  ('ABIERTA',     'EN_PROGRESO', '2026-12-01 13:30', 6,  1),
  ('ABIERTA',     'EN_PROGRESO', '2026-12-01 16:00', 5,  2),
  ('ABIERTA',     'EN_PROGRESO', '2026-12-02 09:30', 20, 2);

COMMIT;

-- Verificación rápida
SELECT 'usuarios' AS tabla, count(*) FROM usuarios
UNION ALL SELECT 'tecnicos', count(*) FROM tecnicos
UNION ALL SELECT 'incidencias', count(*) FROM incidencias
UNION ALL SELECT 'mantenimientos', count(*) FROM mantenimientos;
