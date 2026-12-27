import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { Densidad, ModoTema, TemaService } from '../../core/services/tema.service';
import { ToastService } from '../../core/services/toast.service';
import {
  ESTADOS_INCIDENCIA,
  ESTADOS_INFRAESTRUCTURA,
  ESTADOS_MANTENIMIENTO,
  iniciales,
  tono,
} from '../../core/util/constantes';
import { IconComponent, NombreIcono } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { CategoriasComponent } from '../categorias/categorias.component';

type Pestana = 'perfil' | 'apariencia' | 'categorias' | 'estados' | 'permisos';

/** Lo que cada rol puede hacer (refleja las reglas @PreAuthorize del backend). */
const PERMISOS: { accion: string; roles: string[] }[] = [
  { accion: 'Ver dashboard, inventario, incidencias y mantenimientos', roles: ['USER', 'TECNICO', 'ADMIN'] },
  { accion: 'Reportar incidencias y comentar', roles: ['USER', 'TECNICO', 'ADMIN'] },
  { accion: 'Editar sus propias incidencias', roles: ['USER', 'TECNICO', 'ADMIN'] },
  { accion: 'Cambiar el estado de incidencias (queda en el historial)', roles: ['TECNICO', 'ADMIN'] },
  { accion: 'Editar órdenes de mantenimiento y registrar materiales', roles: ['TECNICO', 'ADMIN'] },
  { accion: 'Crear y eliminar órdenes de mantenimiento', roles: ['ADMIN'] },
  { accion: 'Gestionar inventario, categorías y técnicos', roles: ['ADMIN'] },
  { accion: 'Gestionar usuarios y roles', roles: ['ADMIN'] },
];

const ROLES: Record<string, { etiqueta: string; corto: string; clases: string; descripcion: string }> = {
  ADMIN: { etiqueta: 'Administrador', corto: 'Admin', clases: 'bg-violet-50 text-violet-700 ring-violet-200', descripcion: 'Control total de la plataforma: inventario, personas, roles y eliminaciones.' },
  TECNICO: { etiqueta: 'Técnico', corto: 'Técnico', clases: 'bg-indigo-50 text-indigo-700 ring-indigo-200', descripcion: 'Gestiona el estado de las incidencias, las órdenes de mantenimiento y los materiales.' },
  USER: { etiqueta: 'Usuario reportante', corto: 'Usuario', clases: 'bg-slate-100 text-slate-600 ring-slate-300/50', descripcion: 'Reporta incidencias, comenta y da seguimiento a sus reportes.' },
};

@Component({
  selector: 'app-configuracion',
  imports: [ReactiveFormsModule, PageHeaderComponent, IconComponent, CategoriasComponent],
  template: `
    <app-page-header
      seccion="Sistema"
      titulo="Configuración y preferencias"
      subtitulo="Tu perfil, la apariencia de la plataforma, los catálogos y los permisos por rol."
    />

    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <!-- Navegación de la sección -->
      <nav class="card flex gap-1 overflow-x-auto p-2 lg:sticky lg:top-20 lg:flex-col" aria-label="Secciones de configuración">
        @for (p of pestanas; track p.valor) {
          <button
            type="button"
            class="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors"
            [class]="pestana() === p.valor ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100' : 'text-slate-600 hover:bg-slate-500/5 hover:text-slate-900'"
            [attr.aria-current]="pestana() === p.valor ? 'page' : null"
            (click)="irA(p.valor)"
          >
            <app-icon [nombre]="p.icono" [tamano]="18" />
            <span class="min-w-0">
              <span class="block text-[13.5px] font-semibold">{{ p.etiqueta }}</span>
              <span class="hidden truncate text-[11.5px] font-normal text-slate-400 lg:block">{{ p.ayuda }}</span>
            </span>
          </button>
        }
      </nav>

      <div class="min-w-0 animate-aparecer">
        @switch (pestana()) {
          <!-- ============ PERFIL ============ -->
          @case ('perfil') {
            <div class="grid grid-cols-1 items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
              <article class="card overflow-hidden">
                <div class="relative h-24 overflow-hidden bg-gradient-to-r from-[#4f46e5] via-[#6d28d9] to-[#0b1220]">
                  <div class="reticula absolute inset-0 opacity-60"></div>
                </div>
                <div class="relative px-6 pb-6">
                  <div class="-mt-10 flex flex-wrap items-end gap-4">
                    <span class="grid size-20 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl font-extrabold text-white shadow-xl ring-4 ring-superficie">
                      {{ inicialesUsuario() }}
                    </span>
                    <div class="min-w-0 pt-12 pb-1">
                      <h2 class="truncate text-xl font-semibold text-slate-900">{{ auth.usuario()?.nombre || 'Usuario' }}</h2>
                      <p class="truncate text-[13px] text-slate-500">{{ auth.usuario()?.correo || '—' }}</p>
                    </div>
                    <span class="badge mb-1 ml-auto" [class]="rol().clases">{{ rol().etiqueta }}</span>
                  </div>

                  <form class="mt-7 space-y-5" [formGroup]="perfil" (ngSubmit)="guardarPerfil()" novalidate>
                    <h3 class="section-title"><app-icon nombre="usuario" [tamano]="15" class="text-indigo-600" /> Información del perfil</h3>
                    <div class="grid gap-4 sm:grid-cols-2">
                      <div class="sm:col-span-2">
                        <label class="field-label" for="perfil-nombre">Nombre completo <span class="req">*</span>
                          <span class="ml-auto text-[11.5px] font-medium text-slate-400 tabular-nums">{{ perfil.controls.nombre.value.length }}/150</span>
                        </label>
                        <div class="relative">
                          <app-icon nombre="usuario" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                          <input id="perfil-nombre" class="input pl-9" formControlName="nombre" maxlength="150" autocomplete="name" />
                        </div>
                        @if (perfil.controls.nombre.invalid && perfil.controls.nombre.touched) {
                          <p class="error-text"><app-icon nombre="alerta" [tamano]="13" /> Escribe tu nombre (mínimo 2 caracteres).</p>
                        } @else {
                          <p class="hint-text">Así te verá el equipo en incidencias, comentarios y el historial.</p>
                        }
                      </div>
                      <div>
                        <span class="field-label">Correo de acceso</span>
                        <div class="relative">
                          <app-icon nombre="candado" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                          <input class="input pl-9" [value]="auth.usuario()?.correo || ''" disabled aria-label="Correo de acceso" />
                        </div>
                        <p class="hint-text">{{ esDemo ? 'Es tu cuenta de la demo; no se cambia aquí.' : 'Vinculado a tu cuenta de acceso (Supabase); no se cambia aquí.' }}</p>
                      </div>
                      <div>
                        <span class="field-label">Rol</span>
                        <div class="relative">
                          <app-icon nombre="escudo" [tamano]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                          <input class="input pl-9" [value]="rol().etiqueta" disabled aria-label="Rol" />
                        </div>
                        <p class="hint-text">Lo asigna un administrador desde Usuarios.</p>
                      </div>
                    </div>
                    <div class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-300/40 pt-5">
                      @if (perfil.dirty) {
                        <button type="button" class="btn btn-ghost" (click)="restablecerPerfil()">Descartar</button>
                      }
                      <button type="submit" class="btn btn-primary" [disabled]="guardandoPerfil() || !perfil.dirty">
                        @if (guardandoPerfil()) {
                          <span class="spinner"></span>
                        } @else {
                          <app-icon nombre="check" [tamano]="16" />
                        }
                        Guardar cambios
                      </button>
                    </div>
                  </form>
                </div>
              </article>

              <aside class="space-y-4">
                <article class="card p-5">
                  <h3 class="section-title"><app-icon nombre="escudo" [tamano]="14" class="text-indigo-600" /> Sesión</h3>
                  <dl class="space-y-3 text-[13px]">
                    <div class="flex justify-between gap-4"><dt class="text-slate-500">ID de usuario</dt><dd class="font-mono font-semibold text-slate-900">{{ auth.usuario()?.id ?? '—' }}</dd></div>
                    <div class="flex justify-between gap-4"><dt class="text-slate-500">Autenticación</dt><dd class="font-semibold text-slate-900">{{ esDemo ? 'Simulada en el navegador' : 'Supabase · JWT' }}</dd></div>
                    <div class="flex justify-between gap-4"><dt class="text-slate-500">Token válido hasta</dt><dd class="font-semibold text-slate-900">{{ expiracion() }}</dd></div>
                    <div class="flex justify-between gap-4"><dt class="text-slate-500">API</dt><dd class="truncate font-mono text-[12px] text-slate-700">{{ api }}</dd></div>
                  </dl>
                  <button type="button" class="btn btn-secondary mt-5 w-full text-red-600 hover:text-red-700" (click)="auth.logout()">
                    <app-icon nombre="salir" [tamano]="16" /> Cerrar sesión
                  </button>
                </article>
                <article class="card p-5">
                  <h3 class="section-title"><app-icon nombre="info" [tamano]="14" class="text-indigo-600" /> Tu rol</h3>
                  <p class="text-[13px] text-slate-600">{{ rol().descripcion }}</p>
                  <button type="button" class="mt-3 text-[13px] font-semibold text-indigo-600 hover:underline" (click)="irA('permisos')">Ver todos los permisos →</button>
                </article>
              </aside>
            </div>
          }

          <!-- ============ APARIENCIA ============ -->
          @case ('apariencia') {
            <article class="card">
              <header class="flex flex-wrap items-center gap-4 border-b border-slate-300/40 px-6 py-5">
                <span class="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100"><app-icon nombre="paleta" [tamano]="20" /></span>
                <div class="min-w-0 flex-1">
                  <h2 class="text-[15px] font-semibold text-slate-900">Apariencia y tema</h2>
                  <p class="text-[13px] text-slate-500">Personaliza la visualización de tu estación de trabajo. Se guarda en este navegador.</p>
                </div>
                <div class="tabs" role="tablist" aria-label="Cambio rápido de tema">
                  <button type="button" role="tab" class="tab" [attr.aria-selected]="!tema.oscuro()" (click)="tema.cambiarModo('claro')"><app-icon nombre="sol" [tamano]="15" /> Claro</button>
                  <button type="button" role="tab" class="tab" [attr.aria-selected]="tema.oscuro()" (click)="tema.cambiarModo('oscuro')"><app-icon nombre="luna" [tamano]="15" /> Oscuro</button>
                </div>
              </header>

              <section class="border-b border-slate-300/40 px-6 py-6">
                <h3 class="section-title">Modo visual</h3>
                <div class="grid gap-3 md:grid-cols-3">
                  @for (m of modos; track m.valor) {
                    <button
                      type="button"
                      class="relative rounded-2xl p-4 text-left ring-1 transition"
                      [class]="tema.modo() === m.valor ? 'bg-indigo-50/60 ring-2 ring-indigo-500' : 'bg-slate-500/5 ring-slate-300/60 hover:ring-slate-400/70'"
                      [attr.aria-pressed]="tema.modo() === m.valor"
                      (click)="tema.cambiarModo(m.valor)"
                    >
                      <span class="flex items-start gap-2.5">
                        <app-icon [nombre]="m.icono" [tamano]="18" class="mt-0.5 text-indigo-600" />
                        <span class="min-w-0 flex-1">
                          <span class="block text-[13.5px] font-semibold text-slate-900">{{ m.titulo }}</span>
                          <span class="block text-xs text-slate-500">{{ m.descripcion }}</span>
                        </span>
                        <span class="grid size-5 shrink-0 place-items-center rounded-full ring-1" [class]="tema.modo() === m.valor ? 'bg-marca text-white ring-[#4f46e5]' : 'ring-slate-300'">
                          @if (tema.modo() === m.valor) {
                            <app-icon nombre="check" [tamano]="12" [grosor]="3" />
                          }
                        </span>
                      </span>
                      <!-- Vista previa (colores fijos: muestra cada modo tal cual) -->
                      <span
                        class="mt-4 block overflow-hidden rounded-xl ring-1 ring-black/5"
                        [class]="m.valor === 'sistema' ? 'bg-gradient-to-r from-[#f8fafc] from-50% to-[#0f172a] to-50%' : m.valor === 'oscuro' ? 'bg-[#0f172a]' : 'bg-[#f8fafc]'"
                      >
                        <span class="flex flex-col gap-2 p-3">
                          <span class="flex items-center justify-between"><span class="h-2 w-16 rounded-full" [class]="m.valor === 'oscuro' ? 'bg-[#334155]' : 'bg-[#e2e8f0]'"></span><span class="h-2 w-6 rounded-full bg-[#6366f1]"></span></span>
                          <span class="flex items-center justify-between"><span class="h-2 w-24 rounded-full" [class]="m.valor === 'oscuro' ? 'bg-[#1e293b]' : 'bg-[#e2e8f0]'"></span><span class="h-2 w-8 rounded-full bg-[#22c55e]/70"></span></span>
                          <span class="flex items-center justify-between"><span class="h-2 w-20 rounded-full" [class]="m.valor === 'oscuro' ? 'bg-[#1e293b]' : 'bg-[#e2e8f0]'"></span><span class="h-2 w-5 rounded-full" [class]="m.valor === 'oscuro' ? 'bg-[#334155]' : 'bg-[#cbd5e1]'"></span></span>
                        </span>
                      </span>
                    </button>
                  }
                </div>
              </section>

              <section class="px-6 py-6">
                <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 class="section-title mb-0">Densidad de datos en tablas</h3>
                  <span class="text-xs text-slate-400">Afecta inventario, incidencias, mantenimientos y usuarios</span>
                </div>
                <div class="grid gap-3 md:grid-cols-2">
                  @for (d of densidades; track d.valor) {
                    <button
                      type="button"
                      class="rounded-2xl p-4 text-left ring-1 transition"
                      [class]="tema.densidad() === d.valor ? 'bg-indigo-50/60 ring-2 ring-indigo-500' : 'bg-slate-500/5 ring-slate-300/60 hover:ring-slate-400/70'"
                      [attr.aria-pressed]="tema.densidad() === d.valor"
                      (click)="tema.cambiarDensidad(d.valor)"
                    >
                      <span class="flex items-center gap-2.5">
                        <app-icon nombre="densidad" [tamano]="18" class="text-indigo-600" />
                        <span class="flex-1">
                          <span class="block text-[13.5px] font-semibold text-slate-900">{{ d.titulo }}</span>
                          <span class="block text-xs text-slate-500">{{ d.descripcion }}</span>
                        </span>
                      </span>
                      <span class="mt-4 block rounded-xl bg-slate-500/5 px-3 ring-1 ring-slate-300/50" [class]="d.valor === 'compacta' ? 'py-1' : 'py-2'">
                        @for (f of [1, 2, 3]; track f) {
                          <span class="flex items-center gap-3 border-b border-slate-300/40 last:border-0" [class]="d.valor === 'compacta' ? 'py-1' : 'py-2.5'">
                            <span class="h-2 w-10 rounded-full bg-indigo-200"></span>
                            <span class="h-2 flex-1 rounded-full bg-slate-200"></span>
                            <span class="h-2 w-8 rounded-full bg-emerald-200"></span>
                          </span>
                        }
                      </span>
                    </button>
                  }
                </div>
              </section>
            </article>
          }

          <!-- ============ CATEGORÍAS ============ -->
          @case ('categorias') {
            <app-categorias />
          }

          <!-- ============ CATÁLOGO DE ESTADOS ============ -->
          @case ('estados') {
            <div class="mb-4 flex items-start gap-3 rounded-2xl bg-indigo-50 p-4 text-[13px] text-slate-600 ring-1 ring-indigo-100">
              <app-icon nombre="info" [tamano]="17" class="mt-0.5 text-indigo-600" />
              <p>
                En la base de datos la columna <code class="rounded bg-superficie px-1 font-mono text-[12px] text-slate-800">estado</code>
                es texto libre; el backend solo acepta estos valores y la interfaz los muestra igual en todas las vistas.
              </p>
            </div>
            <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
              @for (g of catalogos; track g.titulo) {
                <article class="card overflow-hidden">
                  <header class="flex items-center gap-3 border-b border-slate-300/40 px-5 py-4">
                    <span class="grid size-9 place-items-center rounded-lg ring-1 ring-inset" [class]="tono(g.tono).tile"><app-icon [nombre]="g.icono" [tamano]="17" /></span>
                    <div>
                      <h2 class="text-[14.5px] font-semibold text-slate-900">{{ g.titulo }}</h2>
                      <p class="font-mono text-[11px] text-slate-400">{{ g.tabla }}.estado</p>
                    </div>
                  </header>
                  <ul class="divide-y divide-slate-300/30">
                    @for (e of g.estados; track e.valor) {
                      <li class="px-5 py-3">
                        <div class="flex items-center justify-between gap-3">
                          <span class="badge badge-sm" [class]="tono(e.tono).badge">
                            <span class="size-1.5 rounded-full" [class]="tono(e.tono).dot"></span>{{ e.etiqueta }}
                          </span>
                          <code class="font-mono text-[11px] text-slate-400">{{ e.valor }}</code>
                        </div>
                        @if (e.descripcion) {
                          <p class="mt-1.5 text-xs text-slate-500">{{ e.descripcion }}</p>
                        }
                      </li>
                    }
                  </ul>
                </article>
              }
            </div>
          }

          <!-- ============ PERMISOS ============ -->
          @case ('permisos') {
            <article class="card overflow-hidden">
              <header class="border-b border-slate-300/40 px-6 py-5">
                <h2 class="text-[15px] font-semibold text-slate-900">Permisos por rol</h2>
                <p class="text-[13px] text-slate-500">Tu rol está resaltado. El backend valida cada permiso; solo un administrador puede cambiar roles.</p>
              </header>
              <div class="relative overflow-x-auto">
                <table class="w-full border-separate border-spacing-0 text-[13px]">
                  <thead>
                    <tr>
                      <th class="th">Acción</th>
                      @for (r of ordenRoles; track r) {
                        <th class="th w-28 text-center" [class.text-indigo-700]="r === rolActual()">{{ roles[r].corto }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody class="[&>tr:last-child>td]:border-b-0">
                    @for (p of permisos; track p.accion) {
                      <tr>
                        <td class="td text-slate-700">{{ p.accion }}</td>
                        @for (r of ordenRoles; track r) {
                          <td class="td text-center" [class.bg-indigo-50]="r === rolActual()">
                            @if (p.roles.includes(r)) {
                              <app-icon nombre="check" [tamano]="16" class="text-emerald-500" />
                            } @else {
                              <span class="text-slate-300">—</span>
                            }
                          </td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </article>
          }
        }
      </div>
    </div>
  `,
})
export class ConfiguracionComponent {
  readonly auth = inject(AuthService);
  readonly tema = inject(TemaService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly tono = tono;
  readonly esDemo = environment.demo;
  readonly api = environment.apiBaseUrl;
  readonly permisos = PERMISOS;
  readonly roles = ROLES;
  readonly ordenRoles = ['USER', 'TECNICO', 'ADMIN'];

  readonly pestanas: { valor: Pestana; etiqueta: string; ayuda: string; icono: NombreIcono }[] = [
    { valor: 'perfil', etiqueta: 'Mi perfil', ayuda: 'Nombre y datos de la cuenta', icono: 'usuario' },
    { valor: 'apariencia', etiqueta: 'Apariencia', ayuda: 'Modo claro/oscuro y densidad', icono: 'paleta' },
    { valor: 'categorias', etiqueta: 'Categorías', ayuda: 'Clasificación del inventario', icono: 'capas' },
    { valor: 'estados', etiqueta: 'Catálogo de estados', ayuda: 'Valores admitidos', icono: 'etiqueta' },
    { valor: 'permisos', etiqueta: 'Permisos por rol', ayuda: 'Qué puede hacer cada rol', icono: 'escudo' },
  ];

  readonly modos: { valor: ModoTema; titulo: string; descripcion: string; icono: NombreIcono }[] = [
    { valor: 'claro', titulo: 'Modo claro', descripcion: 'Contraste diurno optimizado', icono: 'sol' },
    { valor: 'oscuro', titulo: 'Modo oscuro', descripcion: 'Reduce la fatiga visual', icono: 'luna' },
    { valor: 'sistema', titulo: 'Según el sistema', descripcion: 'Sigue la preferencia del equipo', icono: 'monitor' },
  ];

  readonly densidades: { valor: Densidad; titulo: string; descripcion: string }[] = [
    { valor: 'comoda', titulo: 'Cómoda', descripcion: 'Más espacio entre filas, lectura relajada' },
    { valor: 'compacta', titulo: 'Compacta', descripcion: 'Más filas por pantalla para operar rápido' },
  ];

  readonly catalogos = [
    { titulo: 'Incidencias', tabla: 'incidencias', icono: 'alerta' as NombreIcono, tono: 'rojo' as const, estados: ESTADOS_INCIDENCIA },
    { titulo: 'Mantenimientos', tabla: 'mantenimientos', icono: 'llave' as NombreIcono, tono: 'violeta' as const, estados: ESTADOS_MANTENIMIENTO },
    { titulo: 'Infraestructura', tabla: 'infraestructuras', icono: 'server' as NombreIcono, tono: 'azul' as const, estados: ESTADOS_INFRAESTRUCTURA },
  ];

  readonly pestana = signal<Pestana>(this.leerPestana());
  readonly guardandoPerfil = signal(false);

  readonly rolActual = computed(() => this.auth.rol() ?? 'USER');
  readonly rol = computed(() => ROLES[this.rolActual()] ?? ROLES['USER']);
  readonly inicialesUsuario = computed(() => iniciales(this.auth.usuario()?.nombre || 'Usuario'));

  readonly perfil = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
  });

  /** Hora local en que vence el JWT actual. */
  readonly expiracion = computed(() => {
    const token = this.auth.token();
    if (!token) {
      return '—';
    }
    try {
      const exp = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp as number;
      return new Date(exp * 1000).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '—';
    }
  });

  constructor() {
    // Un enlace con otra ?tab= mientras la vista ya está abierta (p. ej. el botón
    // Categorías) también debe cambiar de pestaña, no solo la primera carga.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((p) => this.pestana.set(this.leerPestana(p.get('tab'))));

    // Rellena el formulario cuando el perfil está disponible (sin pisar lo que se edita).
    effect(() => {
      const usuario = this.auth.usuario();
      if (usuario && !this.perfil.dirty) {
        this.perfil.reset({ nombre: usuario.nombre });
      }
    });
  }

  irA(p: Pestana): void {
    this.pestana.set(p);
    this.router.navigate([], { queryParams: { tab: p }, replaceUrl: true });
  }

  restablecerPerfil(): void {
    this.perfil.reset({ nombre: this.auth.usuario()?.nombre ?? '' });
  }

  guardarPerfil(): void {
    if (this.perfil.invalid) {
      this.perfil.markAllAsTouched();
      return;
    }
    this.guardandoPerfil.set(true);
    this.auth.actualizarPerfil(this.perfil.getRawValue().nombre.trim()).subscribe({
      next: (usuario) => {
        this.guardandoPerfil.set(false);
        this.perfil.reset({ nombre: usuario.nombre });
        this.toast.success('Perfil actualizado');
      },
      error: () => this.guardandoPerfil.set(false),
    });
  }

  private leerPestana(tab = this.route.snapshot.queryParamMap.get('tab')): Pestana {
    // Compatibilidad con enlaces anteriores (?tab=cuenta).
    const valor = tab === 'cuenta' ? 'perfil' : tab;
    return valor && ['perfil', 'apariencia', 'categorias', 'estados', 'permisos'].includes(valor)
      ? (valor as Pestana)
      : 'perfil';
  }
}
