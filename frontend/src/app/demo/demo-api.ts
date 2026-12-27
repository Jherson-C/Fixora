import { HttpParams } from '@angular/common/http';
import { AuthResponse } from '../core/models/auth.model';
import { Rol } from '../core/models/usuario.model';
import {
  BaseDemo,
  FilaCategoria,
  FilaComentario,
  FilaHistorial,
  FilaIncidencia,
  FilaInfraestructura,
  FilaMantenimiento,
  FilaMaterial,
  FilaTecnico,
  FilaUsuario,
  TablasDemo,
  fechaLocal,
} from './demo-bd';

/** Error equivalente a las respuestas de GlobalExceptionHandler. */
export class ErrorDemo extends Error {
  constructor(
    readonly status: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export interface PeticionDemo {
  metodo: string;
  /** Ruta sin el prefijo /api, p. ej. "incidencias/4". */
  ruta: string;
  params?: HttpParams;
  cuerpo?: any;
  /** Correo del token; null si la petición no lleva sesión válida. */
  correo: string | null;
}

const INCIDENCIA = ['ABIERTA', 'EN_PROGRESO', 'PENDIENTE', 'RESUELTA', 'CERRADA'];
const INCIDENCIA_CERRADOS = ['RESUELTA', 'CERRADA'];
const MANTENIMIENTO = ['PROGRAMADO', 'EN_EJECUCION', 'COMPLETADO', 'CANCELADO'];
const MANTENIMIENTO_ACTIVOS = ['PROGRAMADO', 'EN_EJECUCION'];
const INFRAESTRUCTURA = ['ACTIVO', 'MANTENIMIENTO', 'CRITICO', 'INACTIVO'];
const ROLES: Rol[] = ['USER', 'TECNICO', 'ADMIN'];

const DURACION_TOKEN_S = 8 * 3600;
const PREFIJO_REFRESH = 'demo-refresh:';

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function base64Url(objeto: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(objeto));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Token con forma de JWT pero sin firma: solo lo lee este mismo navegador. */
function crearSesion(correo: string): AuthResponse {
  const exp = Math.floor(Date.now() / 1000) + DURACION_TOKEN_S;
  return {
    access_token: `${base64Url({ alg: 'none' })}.${base64Url({ email: correo, exp })}.demo`,
    refresh_token: PREFIJO_REFRESH + correo,
    expires_in: DURACION_TOKEN_S,
    token_type: 'bearer',
  };
}

function validarEstado(estado: string, permitidos: string[], entidad: string): string {
  const valor = (estado ?? '').trim().toUpperCase();
  if (!permitidos.includes(valor)) {
    throw new ErrorDemo(422, `Estado de ${entidad} no válido: '${estado}'. Valores permitidos: ${permitidos.join(', ')}`);
  }
  return valor;
}

/**
 * Backend simulado de la demo: mismas rutas, permisos y reglas de negocio que
 * los controladores y servicios de Spring Boot, sobre datos en el navegador.
 *
 * shortcut: no repite las validaciones de longitud y formato (@Valid), que ya
 * hacen los formularios; añadirlas si la demo recibe datos de otra fuente.
 */
export function atender(bd: BaseDemo, peticion: PeticionDemo): unknown {
  return new ApiDemo(bd, peticion).responder();
}

class ApiDemo {
  private readonly t: TablasDemo;

  constructor(
    private readonly bd: BaseDemo,
    private readonly p: PeticionDemo,
  ) {
    this.t = bd.tablas;
  }

  responder(): unknown {
    const [recurso, detalle] = this.p.ruta.split('/');
    if (recurso === 'auth') {
      return this.auth(detalle);
    }
    this.actual();
    if (recurso === 'incidencias' && detalle === 'paginado') {
      return this.paginar();
    }

    const id = detalle === undefined ? null : Number(detalle);
    switch (recurso) {
      case 'usuarios':
        return this.usuarios(id);
      case 'tecnicos':
        return this.tecnicos(id);
      case 'categorias-infraestructura':
        return this.categorias(id);
      case 'infraestructuras':
        return this.infraestructuras(id);
      case 'incidencias':
        return this.incidencias(id);
      case 'mantenimientos':
        return this.mantenimientos(id);
      case 'materiales-usados':
        return this.materiales(id);
      case 'comentarios-incidencia':
        return this.comentarios(id);
      case 'historial-estados':
        return this.historial(id);
      default:
        throw new ErrorDemo(404, 'El recurso solicitado no existe.');
    }
  }

  // ---------- Autenticación ----------

  private auth(accion: string): unknown {
    const c = this.p.cuerpo ?? {};
    switch (accion) {
      case 'login':
        // Las contraseñas no se guardan ni se comprueban: basta con que la cuenta exista.
        if (!this.t.usuarios.some((u) => igual(u.correo, c.email))) {
          throw new ErrorDemo(401, 'Correo o contraseña incorrectos');
        }
        return crearSesion(c.email);
      case 'register':
        this.exigirCorreoLibre(this.t.usuarios, c.email, 'Conflicto: El correo ya se encuentra registrado');
        this.insertar('usuarios', { nombre: c.nombre, correo: c.email, rol: 'USER' });
        return {};
      case 'refresh': {
        const correo = String(c.refresh_token ?? '').slice(PREFIJO_REFRESH.length);
        if (!this.t.usuarios.some((u) => igual(u.correo, correo))) {
          throw new ErrorDemo(401, 'La sesión expiró. Inicia sesión nuevamente.');
        }
        return crearSesion(correo);
      }
      case 'recover':
      case 'reset-password':
      case 'logout':
        return {};
      case 'me': {
        const yo = this.actual();
        if (this.p.metodo === 'PUT') {
          yo.nombre = c.nombre.trim();
        }
        return yo;
      }
      default:
        throw new ErrorDemo(404, 'El recurso solicitado no existe.');
    }
  }

  private actual(): FilaUsuario {
    const correo = this.p.correo;
    const usuario = correo && this.t.usuarios.find((u) => igual(u.correo, correo));
    if (!usuario) {
      throw new ErrorDemo(401, 'Sesión no válida o expirada. Vuelve a iniciar sesión.');
    }
    return usuario;
  }

  private exigirRol(...roles: Rol[]): void {
    if (!roles.includes(this.actual().rol ?? 'USER')) {
      throw new ErrorDemo(403, 'No tienes permisos para realizar esta acción.');
    }
  }

  // ---------- Recursos ----------

  private usuarios(id: number | null): unknown {
    const c = this.p.cuerpo;
    this.exigirRol('ADMIN');
    switch (this.p.metodo) {
      case 'POST':
        this.exigirCorreoLibre(this.t.usuarios, c.correo, 'Conflicto: El correo ya se encuentra registrado');
        return this.insertar('usuarios', { nombre: c.nombre, correo: c.correo, rol: 'USER' });
      case 'PUT': {
        const fila = this.buscar('usuarios', id, 'Usuario no encontrado');
        this.exigirCorreoLibre(this.t.usuarios, c.correo, 'Conflicto: El correo ya se encuentra registrado en otro usuario', id);
        if (!ROLES.includes(c.rol)) {
          throw new ErrorDemo(400, `Rol inválido (${c.rol}). Roles permitidos: ${ROLES.join(', ')}`);
        }
        return Object.assign(fila, { nombre: c.nombre, correo: c.correo, rol: c.rol });
      }
      case 'DELETE': {
        const { id: usuarioId } = this.buscar('usuarios', id, 'Usuario no encontrado');
        this.t.incidencias.filter((i) => i.usuarioId === usuarioId).forEach((i) => this.borrarIncidencia(i.id));
        this.t.comentarios = this.t.comentarios.filter((x) => x.autorId !== usuarioId);
        this.t.historial = this.t.historial.filter((x) => x.usuarioQueCambioId !== usuarioId);
        this.t.usuarios = this.t.usuarios.filter((x) => x.id !== usuarioId);
        return null;
      }
      default:
        return id === null ? this.t.usuarios : this.buscar('usuarios', id, 'Usuario no encontrado');
    }
  }

  private tecnicos(id: number | null): unknown {
    const c = this.p.cuerpo;
    if (this.p.metodo !== 'GET') {
      this.exigirRol('ADMIN');
    }
    const datos = (): Omit<FilaTecnico, 'id'> => ({
      nombre: c.nombre,
      apellido: c.apellido,
      especialidad: c.especialidad,
      correo: c.correo.trim().toLowerCase(),
      telefono: c.telefono,
    });
    switch (this.p.metodo) {
      case 'POST':
        this.exigirCorreoLibre(this.t.tecnicos, c.correo, 'Ya existe un técnico con el correo');
        return this.insertar('tecnicos', datos());
      case 'PUT': {
        const fila = this.buscar('tecnicos', id, 'Técnico no encontrado');
        this.exigirCorreoLibre(this.t.tecnicos, c.correo, 'Ya existe otro técnico con el correo', id);
        return Object.assign(fila, datos());
      }
      case 'DELETE': {
        const { id: tecnicoId } = this.buscar('tecnicos', id, 'Técnico no encontrado');
        const ordenes = this.t.mantenimientos.filter((m) => m.tecnicoId === tecnicoId);
        const activas = ordenes.filter((m) => MANTENIMIENTO_ACTIVOS.includes(m.estado)).length;
        if (activas > 0) {
          throw new ErrorDemo(409, `El técnico tiene ${activas} mantenimiento(s) activo(s). Reasígnalos o ciérralos antes de eliminarlo.`);
        }
        ordenes.forEach((m) => this.borrarMantenimiento(m.id));
        this.t.tecnicos = this.t.tecnicos.filter((x) => x.id !== tecnicoId);
        return null;
      }
      default:
        return id === null ? this.t.tecnicos : this.buscar('tecnicos', id, 'Técnico no encontrado');
    }
  }

  private categorias(id: number | null): unknown {
    const c = this.p.cuerpo;
    if (this.p.metodo !== 'GET') {
      this.exigirRol('ADMIN');
    }
    const datos = (): Omit<FilaCategoria, 'id'> => {
      const nombre = c.nombre.trim();
      if (this.t.categorias.some((x) => x.id !== id && igual(x.nombre, nombre))) {
        throw new ErrorDemo(409, `Ya existe una categoría llamada '${nombre}'`);
      }
      return { nombre, descripcion: c.descripcion, estadoActivo: c.estadoActivo };
    };
    switch (this.p.metodo) {
      case 'POST':
        return this.insertar('categorias', datos());
      case 'PUT':
        return Object.assign(this.buscar('categorias', id, 'Categoría no encontrada'), datos());
      case 'DELETE': {
        const { id: categoriaId } = this.buscar('categorias', id, 'Categoría no encontrada');
        const activos = this.t.infraestructuras.filter((x) => x.categoriaId === categoriaId).length;
        if (activos > 0) {
          throw new ErrorDemo(409, `La categoría tiene ${activos} activo(s) asignado(s). Desactívala en lugar de eliminarla.`);
        }
        this.t.categorias = this.t.categorias.filter((x) => x.id !== categoriaId);
        return null;
      }
      default:
        return id === null ? this.t.categorias : this.buscar('categorias', id, 'Categoría no encontrada');
    }
  }

  private infraestructuras(id: number | null): unknown {
    const c = this.p.cuerpo;
    if (this.p.metodo !== 'GET') {
      this.exigirRol('ADMIN');
    }
    const datos = (): Omit<FilaInfraestructura, 'id'> => ({
      nombre: c.nombre,
      ubicacion: c.ubicacion,
      descripcion: c.descripcion,
      estado: validarEstado(c.estado, INFRAESTRUCTURA, 'infraestructura'),
      categoriaId: this.buscar('categorias', c.categoria?.id, 'Categoría no encontrada').id,
    });
    switch (this.p.metodo) {
      case 'POST': {
        const nueva = datos();
        const categoria = this.buscar('categorias', nueva.categoriaId, 'Categoría no encontrada');
        if (!categoria.estadoActivo) {
          throw new ErrorDemo(422, `La categoría '${categoria.nombre}' está inactiva; no admite activos nuevos.`);
        }
        return this.verInfraestructura(this.insertar('infraestructuras', nueva));
      }
      case 'PUT':
        return this.verInfraestructura(
          Object.assign(this.buscar('infraestructuras', id, 'Infraestructura no encontrada'), datos()),
        );
      case 'DELETE': {
        const { id: activoId } = this.buscar('infraestructuras', id, 'Infraestructura no encontrada');
        const incidencias = this.t.incidencias.filter((i) => i.infraestructuraId === activoId);
        const abiertas = incidencias.filter((i) => !INCIDENCIA_CERRADOS.includes(i.estado)).length;
        if (abiertas > 0) {
          throw new ErrorDemo(409, `El activo tiene ${abiertas} incidencia(s) abierta(s). Resuélvelas antes de eliminarlo.`);
        }
        incidencias.forEach((i) => this.borrarIncidencia(i.id));
        this.t.infraestructuras = this.t.infraestructuras.filter((x) => x.id !== activoId);
        return null;
      }
      default:
        return id === null
          ? this.t.infraestructuras.map((x) => this.verInfraestructura(x))
          : this.verInfraestructura(this.buscar('infraestructuras', id, 'Infraestructura no encontrada'));
    }
  }

  private incidencias(id: number | null): unknown {
    const c = this.p.cuerpo;
    const yo = this.actual();
    switch (this.p.metodo) {
      case 'POST':
        return this.verIncidencia(
          this.insertar('incidencias', {
            titulo: c.titulo,
            descripcion: c.descripcion,
            estado: 'ABIERTA',
            infraestructuraId: this.buscar('infraestructuras', c.infraestructura?.id, 'Infraestructura no encontrada').id,
            usuarioId: yo.id,
          }),
        );
      case 'PUT': {
        const fila = this.buscar('incidencias', id, 'Incidencia no encontrada');
        if (yo.rol === 'USER' && fila.usuarioId !== yo.id) {
          throw new ErrorDemo(403, 'Solo el propietario, un técnico o un administrador puede modificar este recurso');
        }
        const anterior = fila.estado;
        const nuevo = validarEstado(c.estado, INCIDENCIA, 'incidencia');
        if (nuevo !== anterior && yo.rol === 'USER') {
          throw new ErrorDemo(403, 'Solo administradores o técnicos pueden cambiar el estado de la incidencia');
        }
        Object.assign(fila, {
          titulo: c.titulo,
          descripcion: c.descripcion,
          estado: nuevo,
          infraestructuraId: this.buscar('infraestructuras', c.infraestructura?.id, 'Infraestructura no encontrada').id,
        });
        if (INCIDENCIA_CERRADOS.includes(nuevo)) {
          this.cerrarOrdenesActivas(fila.id);
        }
        if (nuevo !== anterior) {
          this.registrarCambio(fila.id, anterior, nuevo, yo.id);
        }
        return this.verIncidencia(fila);
      }
      case 'DELETE':
        this.exigirRol('ADMIN');
        this.borrarIncidencia(this.buscar('incidencias', id, 'Incidencia no encontrada').id);
        return null;
      default:
        return id === null
          ? this.t.incidencias.map((x) => this.verIncidencia(x))
          : this.verIncidencia(this.buscar('incidencias', id, 'Incidencia no encontrada'));
    }
  }

  private mantenimientos(id: number | null): unknown {
    const c = this.p.cuerpo;
    const datos = (): Omit<FilaMantenimiento, 'id'> => {
      const orden = {
        descripcion: c.descripcion,
        fechaInicio: c.fechaInicio,
        fechaFin: c.fechaFin ?? null,
        estado: validarEstado(c.estado, MANTENIMIENTO, 'mantenimiento'),
        observaciones: c.observaciones ?? null,
        incidenciaId: this.buscar('incidencias', c.incidencia?.id, 'Incidencia no encontrada').id,
        tecnicoId: this.buscar('tecnicos', c.tecnico?.id, 'Técnico no encontrado').id,
      };
      if (orden.fechaFin && new Date(orden.fechaFin) < new Date(orden.fechaInicio)) {
        throw new ErrorDemo(422, 'La fecha de fin no puede ser anterior a la fecha de inicio.');
      }
      if (orden.estado === 'COMPLETADO' && !orden.fechaFin) {
        throw new ErrorDemo(422, 'Un mantenimiento COMPLETADO debe registrar su fecha de fin.');
      }
      return orden;
    };
    switch (this.p.metodo) {
      case 'POST': {
        this.exigirRol('ADMIN');
        const nueva = datos();
        const incidencia = this.buscar('incidencias', nueva.incidenciaId, 'Incidencia no encontrada');
        if (INCIDENCIA_CERRADOS.includes(incidencia.estado)) {
          throw new ErrorDemo(422, `La incidencia INC-${incidencia.id} ya está resuelta o cerrada; no se le pueden programar mantenimientos.`);
        }
        if (this.t.mantenimientos.some((m) => m.incidenciaId === incidencia.id && MANTENIMIENTO_ACTIVOS.includes(m.estado))) {
          throw new ErrorDemo(422, 'Ya existe un mantenimiento abierto o en curso para esta incidencia.');
        }
        const fila = this.insertar('mantenimientos', nueva);
        if (incidencia.estado === 'ABIERTA') {
          incidencia.estado = 'EN_PROGRESO';
          this.registrarCambio(incidencia.id, 'ABIERTA', 'EN_PROGRESO', this.actual().id);
        }
        return this.verMantenimiento(fila);
      }
      case 'PUT':
        this.exigirRol('ADMIN', 'TECNICO');
        return this.verMantenimiento(
          Object.assign(this.buscar('mantenimientos', id, 'Mantenimiento no encontrado'), datos()),
        );
      case 'DELETE':
        this.exigirRol('ADMIN');
        this.borrarMantenimiento(this.buscar('mantenimientos', id, 'Mantenimiento no encontrado').id);
        return null;
      default:
        return id === null
          ? this.t.mantenimientos.map((x) => this.verMantenimiento(x))
          : this.verMantenimiento(this.buscar('mantenimientos', id, 'Mantenimiento no encontrado'));
    }
  }

  private materiales(id: number | null): unknown {
    const c = this.p.cuerpo;
    const datos = (): Omit<FilaMaterial, 'id'> => ({
      nombreMaterial: c.nombreMaterial,
      cantidad: c.cantidad,
      costoUnitario: c.costoUnitario,
      mantenimientoId: this.buscar('mantenimientos', c.mantenimiento?.id, 'Mantenimiento no encontrado').id,
    });
    switch (this.p.metodo) {
      case 'POST':
        this.exigirRol('ADMIN', 'TECNICO');
        return this.verMaterial(this.insertar('materiales', datos()));
      case 'PUT':
        this.exigirRol('ADMIN', 'TECNICO');
        return this.verMaterial(Object.assign(this.buscar('materiales', id, 'Material usado no encontrado'), datos()));
      case 'DELETE': {
        this.exigirRol('ADMIN');
        const fila = this.buscar('materiales', id, 'Material usado no encontrado');
        this.t.materiales = this.t.materiales.filter((x) => x !== fila);
        return null;
      }
      default:
        return id === null
          ? this.t.materiales.map((x) => this.verMaterial(x))
          : this.verMaterial(this.buscar('materiales', id, 'Material usado no encontrado'));
    }
  }

  private comentarios(id: number | null): unknown {
    const c = this.p.cuerpo;
    const yo = this.actual();
    switch (this.p.metodo) {
      case 'POST':
        return this.verComentario(
          this.insertar('comentarios', {
            contenidoTexto: c.contenidoTexto,
            fechaCreacion: c.fechaCreacion ?? fechaLocal(),
            incidenciaId: this.buscar('incidencias', c.incidencia?.id, 'Incidencia no encontrada').id,
            autorId: yo.id,
          }),
        );
      case 'PUT': {
        const fila = this.buscar('comentarios', id, 'Comentario no encontrado');
        if (yo.rol !== 'ADMIN' && fila.autorId !== yo.id) {
          throw new ErrorDemo(403, 'Solo el propietario o un administrador puede modificar este recurso');
        }
        fila.contenidoTexto = c.contenidoTexto;
        return this.verComentario(fila);
      }
      case 'DELETE': {
        this.exigirRol('ADMIN');
        const fila = this.buscar('comentarios', id, 'Comentario no encontrado');
        this.t.comentarios = this.t.comentarios.filter((x) => x !== fila);
        return null;
      }
      default:
        return id === null
          ? this.t.comentarios.map((x) => this.verComentario(x))
          : this.verComentario(this.buscar('comentarios', id, 'Comentario no encontrado'));
    }
  }

  /** La interfaz solo consulta el historial: los cambios los registra cada operación. */
  private historial(id: number | null): unknown {
    if (this.p.metodo !== 'GET') {
      throw new ErrorDemo(405, 'La demo no permite editar el historial.');
    }
    return id === null
      ? this.t.historial.map((x) => this.verHistorial(x))
      : this.verHistorial(this.buscar('historial', id, 'Historial de estado no encontrado'));
  }

  /** GET /incidencias/paginado: mismos filtros que IncidenciaSpecs. */
  private paginar(): unknown {
    const valor = (clave: string) => this.p.params?.get(clave)?.trim() ?? '';
    const q = valor('q').toLowerCase();
    const codigo = /^(?:inc-?)?(\d{1,11})$/.exec(q)?.[1];
    const conOrden = new Set(
      this.t.mantenimientos.filter((m) => m.estado !== 'CANCELADO').map((m) => m.incidenciaId),
    );

    const filas = this.t.incidencias
      .map((x) => this.verIncidencia(x))
      .filter(
        (i) =>
          (!q ||
            (codigo !== undefined && i.id === Number(codigo)) ||
            [i.titulo, i.descripcion, i.infraestructura.nombre, i.usuario.nombre].some((s) => s.toLowerCase().includes(q))) &&
          (!valor('estado') || i.estado === valor('estado').toUpperCase()) &&
          (valor('activas') !== 'true' || !INCIDENCIA_CERRADOS.includes(i.estado)) &&
          (!valor('categoriaId') || i.infraestructura.categoria.id === Number(valor('categoriaId'))) &&
          (!valor('infraestructuraId') || i.infraestructura.id === Number(valor('infraestructuraId'))) &&
          (!valor('usuarioId') || i.usuario.id === Number(valor('usuarioId'))) &&
          (!valor('asignacion') || conOrden.has(i.id) === (valor('asignacion') === 'con')),
      );

    // La interfaz siempre pide sort=id,desc.
    filas.sort((a, b) => b.id - a.id);

    const size = Number(valor('size')) || 10;
    const number = Number(valor('page')) || 0;
    return {
      content: filas.slice(number * size, (number + 1) * size),
      page: { size, number, totalElements: filas.length, totalPages: Math.ceil(filas.length / size) },
    };
  }

  // ---------- Reglas compartidas ----------

  private registrarCambio(incidenciaId: number, estadoAnterior: string, estadoNuevo: string, usuarioQueCambioId: number): void {
    this.insertar('historial', { estadoAnterior, estadoNuevo, fechaCambio: fechaLocal(), incidenciaId, usuarioQueCambioId });
  }

  /** Al resolver o cerrar una incidencia no quedan órdenes activas. */
  private cerrarOrdenesActivas(incidenciaId: number): void {
    const ahora = fechaLocal();
    for (const m of this.t.mantenimientos) {
      if (m.incidenciaId !== incidenciaId || !MANTENIMIENTO_ACTIVOS.includes(m.estado)) {
        continue;
      }
      if (m.estado === 'PROGRAMADO') {
        m.estado = 'CANCELADO';
      } else {
        m.estado = 'COMPLETADO';
        m.fechaFin ??= new Date(m.fechaInicio) > new Date(ahora) ? m.fechaInicio : ahora;
      }
    }
  }

  private borrarIncidencia(id: number): void {
    this.t.mantenimientos.filter((m) => m.incidenciaId === id).forEach((m) => this.borrarMantenimiento(m.id));
    this.t.comentarios = this.t.comentarios.filter((x) => x.incidenciaId !== id);
    this.t.historial = this.t.historial.filter((x) => x.incidenciaId !== id);
    this.t.incidencias = this.t.incidencias.filter((x) => x.id !== id);
  }

  private borrarMantenimiento(id: number): void {
    this.t.materiales = this.t.materiales.filter((x) => x.mantenimientoId !== id);
    this.t.mantenimientos = this.t.mantenimientos.filter((x) => x.id !== id);
  }

  private exigirCorreoLibre(filas: { id: number; correo: string }[], correo: string, mensaje: string, exceptoId: number | null = null): void {
    if (filas.some((x) => x.id !== exceptoId && igual(x.correo, correo))) {
      throw new ErrorDemo(409, `${mensaje} (${correo})`);
    }
  }

  private buscar<K extends keyof TablasDemo>(tabla: K, id: number | null | undefined, mensaje: string): TablasDemo[K][number] {
    const fila = (this.t[tabla] as { id: number }[]).find((x) => x.id === id);
    if (!fila) {
      throw new ErrorDemo(404, `${mensaje} con ID: ${id}`);
    }
    return fila as TablasDemo[K][number];
  }

  private insertar<K extends keyof TablasDemo>(tabla: K, datos: Omit<TablasDemo[K][number], 'id'>): TablasDemo[K][number] {
    const fila = { id: ++this.bd.ultimoId[tabla], ...datos } as TablasDemo[K][number];
    (this.t[tabla] as TablasDemo[K][number][]).push(fila);
    return fila;
  }

  // ---------- Relaciones resueltas, como las serializa el backend ----------

  private verInfraestructura({ categoriaId, ...x }: FilaInfraestructura) {
    return { ...x, categoria: this.buscar('categorias', categoriaId, 'Categoría no encontrada') };
  }

  private verIncidencia({ usuarioId, infraestructuraId, ...x }: FilaIncidencia) {
    return {
      ...x,
      usuario: this.buscar('usuarios', usuarioId, 'Usuario no encontrado'),
      infraestructura: this.verInfraestructura(
        this.buscar('infraestructuras', infraestructuraId, 'Infraestructura no encontrada'),
      ),
    };
  }

  private verMantenimiento({ incidenciaId, tecnicoId, ...x }: FilaMantenimiento) {
    return {
      ...x,
      incidencia: this.verIncidencia(this.buscar('incidencias', incidenciaId, 'Incidencia no encontrada')),
      tecnico: this.buscar('tecnicos', tecnicoId, 'Técnico no encontrado'),
    };
  }

  private verMaterial({ mantenimientoId, ...x }: FilaMaterial) {
    return {
      ...x,
      mantenimiento: this.verMantenimiento(this.buscar('mantenimientos', mantenimientoId, 'Mantenimiento no encontrado')),
    };
  }

  private verComentario({ incidenciaId, autorId, ...x }: FilaComentario) {
    return {
      ...x,
      incidencia: this.verIncidencia(this.buscar('incidencias', incidenciaId, 'Incidencia no encontrada')),
      autor: this.buscar('usuarios', autorId, 'Usuario no encontrado'),
    };
  }

  private verHistorial({ incidenciaId, usuarioQueCambioId, ...x }: FilaHistorial) {
    return {
      ...x,
      incidencia: this.verIncidencia(this.buscar('incidencias', incidenciaId, 'Incidencia no encontrada')),
      usuarioQueCambio: this.buscar('usuarios', usuarioQueCambioId, 'Usuario no encontrado'),
    };
  }
}
