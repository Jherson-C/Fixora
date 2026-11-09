import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { extraerMensajeError } from '../../../core/util/error.util';
import { IconComponent, NombreIcono } from '../../../shared/components/icon/icon.component';
import { LogoComponent } from '../../../shared/components/logo/logo.component';

type Modo = 'login' | 'registro';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, IconComponent, LogoComponent],
  template: `
    <div class="fondo-app grid min-h-dvh lg:grid-cols-[minmax(0,1.15fr)_minmax(440px,1fr)]">
      <!-- Panel de marca -->
      <section class="tema-fijo relative hidden flex-col justify-between gap-10 overflow-hidden bg-[radial-gradient(1200px_600px_at_10%_0%,#13254a_0%,var(--color-navy-900)_55%,var(--color-navy-950)_100%)] px-14 py-12 text-white lg:flex">
        <div
          class="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(148_163_184/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(148_163_184/0.06)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_30%_30%,#000_30%,transparent_75%)]"
          aria-hidden="true"
        ></div>

        <div class="relative">
          <app-logo [tamano]="44" variante="oscuro" [conTexto]="true" />
        </div>

        <div class="relative">
          <span class="inline-flex items-center gap-2 rounded-full bg-indigo-600/15 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-400/30">
            <span class="size-1.5 rounded-full bg-emerald-400"></span>
            Plataforma de operaciones de TI
          </span>
          <h1 class="mt-5 max-w-xl text-4xl leading-[1.1] font-extrabold tracking-tight xl:text-5xl">
            Del reporte del fallo<br />a la
            <span class="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">reparación verificada</span>.
          </h1>
          <p class="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-400">
            Centraliza el inventario de infraestructura, el reporte de incidencias y las órdenes de mantenimiento con trazabilidad
            completa de cada cambio.
          </p>

          <div class="mt-9 grid max-w-xl grid-cols-2 gap-3">
            @for (f of funciones; track f.titulo) {
              <div class="flex gap-3 rounded-xl bg-white/[0.03] p-3.5 ring-1 ring-white/10">
                <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/25">
                  <app-icon [nombre]="f.icono" [tamano]="17" />
                </span>
                <div>
                  <strong class="block text-[13.5px] font-semibold text-slate-100">{{ f.titulo }}</strong>
                  <span class="text-[12.5px] leading-snug text-slate-400">{{ f.texto }}</span>
                </div>
              </div>
            }
          </div>
        </div>

        <div class="relative flex flex-wrap gap-5 text-xs text-slate-500">
          <span class="flex items-center gap-1.5"><app-icon nombre="candado" [tamano]="14" /> Autenticación JWT (Supabase)</span>
          <span class="flex items-center gap-1.5"><app-icon nombre="escudo" [tamano]="14" /> Permisos por rol</span>
          <span class="flex items-center gap-1.5"><app-icon nombre="historial" [tamano]="14" /> Historial auditable</span>
        </div>
      </section>

      <!-- Formulario -->
      <section class="flex items-center justify-center px-6 py-12 sm:px-8">
        <div class="card w-full max-w-[460px] p-8 sm:p-10">
        <div class="w-full max-w-[400px]">
          <div class="mb-8 lg:hidden">
            <app-logo [tamano]="40" variante="claro" [conTexto]="true" />
          </div>

          <h2 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">{{ modo() === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta' }}</h2>
          <p class="mt-1.5 text-sm text-slate-500">
            {{ modo() === 'login' ? 'Ingresa con tu correo corporativo para acceder al Centro de Mando.' : 'Las cuentas nuevas se crean con rol Usuario; un administrador puede ampliar tus permisos.' }}
          </p>

          <div class="my-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
            <button type="button" role="tab" class="h-9 rounded-lg text-[13.5px] font-semibold transition" [class]="modo() === 'login' ? activo : inactivo" [attr.aria-selected]="modo() === 'login'" (click)="cambiarModo('login')">Iniciar sesión</button>
            <button type="button" role="tab" class="h-9 rounded-lg text-[13.5px] font-semibold transition" [class]="modo() === 'registro' ? activo : inactivo" [attr.aria-selected]="modo() === 'registro'" (click)="cambiarModo('registro')">Registrarse</button>
          </div>

          @if (aviso(); as a) {
            <div class="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-[13px] text-amber-800 ring-1 ring-amber-200" role="status">
              <app-icon nombre="reloj" [tamano]="16" class="mt-px" />
              <p>{{ a }}</p>
            </div>
          }
          @if (error()) {
            <div class="mb-4 flex items-start gap-2.5 rounded-xl bg-red-50 p-3.5 text-[13px] text-red-700 ring-1 ring-red-200" role="alert">
              <app-icon nombre="alerta" [tamano]="16" class="mt-px" />
              <p>{{ error() }}</p>
            </div>
          }
          @if (mensaje()) {
            <div class="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-[13px] text-emerald-700 ring-1 ring-emerald-200" role="status">
              <app-icon nombre="check" [tamano]="16" class="mt-px" />
              <p>{{ mensaje() }}</p>
            </div>
          }

          <form class="space-y-4" [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
            @if (modo() === 'registro') {
              <div>
                <label class="field-label" for="nombre">Nombre completo</label>
                <div class="relative">
                  <app-icon nombre="usuario" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                  <input id="nombre" class="input h-11 pl-10" formControlName="nombre" autocomplete="name" placeholder="Adrián Vega" />
                </div>
                @if (campoInvalido('nombre')) {
                  <p class="error-text">El nombre es obligatorio.</p>
                }
              </div>
            }

            <div>
              <label class="field-label" for="email">Correo electrónico</label>
              <div class="relative">
                <app-icon nombre="correo" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                <input id="email" type="email" class="input h-11 pl-10" formControlName="email" placeholder="usuario@organizacion.com" autocomplete="username" />
              </div>
              @if (campoInvalido('email')) {
                <p class="error-text">Ingresa un correo válido.</p>
              }
            </div>

            <div>
              <label class="field-label" for="password">Contraseña</label>
              <div class="relative">
                <app-icon nombre="candado" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  [type]="verClave() ? 'text' : 'password'"
                  class="input h-11 pr-11 pl-10"
                  formControlName="password"
                  placeholder="••••••••"
                  [autocomplete]="modo() === 'login' ? 'current-password' : 'new-password'"
                />
                <button
                  type="button"
                  class="btn-icon absolute top-1/2 right-1.5 -translate-y-1/2"
                  (click)="verClave.set(!verClave())"
                  [attr.aria-label]="verClave() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                >
                  <app-icon [nombre]="verClave() ? 'ocultar' : 'ver'" [tamano]="17" />
                </button>
              </div>
              @if (campoInvalido('password')) {
                <p class="error-text">Mínimo 6 caracteres.</p>
              }
            </div>

            @if (modo() === 'login') {
              <label class="flex cursor-pointer items-center gap-2.5 text-[13px] text-slate-600 select-none">
                <input type="checkbox" formControlName="recordar" class="size-4 cursor-pointer rounded border-slate-300 accent-indigo-600" />
                Mantener sesión iniciada en este equipo
              </label>
              <p class="-mt-2 pl-6.5 text-[11.5px] text-slate-400">
                Si no lo marcas, la sesión se cierra al cerrar la pestaña.
              </p>
            }

            <button type="submit" class="btn btn-primary !mt-6 h-11 w-full text-[14.5px]" [disabled]="cargando()">
              @if (cargando()) {
                <span class="spinner"></span>
              }
              {{ modo() === 'login' ? 'Ingresar al Centro de Mando' : 'Crear cuenta' }}
              @if (!cargando()) {
                <app-icon nombre="flecha" [tamano]="16" />
              }
            </button>
          </form>

          <p class="mt-8 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <app-icon nombre="candado" [tamano]="12" /> Conexión protegida · FIXORA © {{ anio }}
          </p>
        </div>
        </div>
      </section>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  readonly anio = new Date().getFullYear();
  readonly activo = 'bg-superficie text-slate-900 shadow-sm ring-1 ring-slate-200';
  readonly inactivo = 'text-slate-500 hover:text-slate-900';
  readonly modo = signal<Modo>('login');
  readonly cargando = signal(false);
  readonly verClave = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');

  /** Explica por qué se volvió al login (?motivo=expirada | requerida). */
  readonly aviso = signal(
    {
      expirada: 'Tu sesión expiró o dejó de ser válida. Inicia sesión nuevamente para continuar.',
      invalida: 'Tu sesión dejó de ser válida. Inicia sesión nuevamente.',
      requerida: 'Inicia sesión para acceder a esa sección.',
    }[this.route.snapshot.queryParamMap.get('motivo') ?? ''] ?? '',
  );

  readonly funciones: { icono: NombreIcono; titulo: string; texto: string }[] = [
    { icono: 'server', titulo: 'Inventario de activos', texto: 'Infraestructura por categoría, ubicación y estado.' },
    { icono: 'alerta', titulo: 'Incidencias', texto: 'Reporte, priorización y comentarios del equipo.' },
    { icono: 'llave', titulo: 'Mantenimientos', texto: 'Órdenes de trabajo, técnicos y materiales usados.' },
    { icono: 'historial', titulo: 'Trazabilidad', texto: 'Historial de cada cambio de estado y su autor.' },
  ];

  readonly formulario = this.fb.nonNullable.group({
    nombre: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    recordar: [false],
  });

  campoInvalido(campo: 'nombre' | 'email' | 'password'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  cambiarModo(modo: Modo): void {
    this.modo.set(modo);
    this.error.set('');
    this.mensaje.set('');
    const nombre = this.formulario.controls.nombre;
    if (modo === 'registro') {
      nombre.setValidators([Validators.required]);
    } else {
      nombre.clearValidators();
    }
    nombre.updateValueAndValidity();
  }

  enviar(): void {
    this.error.set('');
    this.mensaje.set('');

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { nombre, email, password, recordar } = this.formulario.getRawValue();
    this.aviso.set('');
    this.cargando.set(true);

    if (this.modo() === 'registro') {
      this.auth.register({ nombre: nombre.trim(), email: email.trim(), password }).subscribe({
        next: () => {
          this.cargando.set(false);
          this.cambiarModo('login');
          this.formulario.controls.password.reset('');
          this.mensaje.set('Cuenta creada. Ahora inicia sesión con tus credenciales.');
          this.toast.success('Registro exitoso');
        },
        error: (err) => {
          this.cargando.set(false);
          this.error.set(extraerMensajeError(err));
        },
      });
      return;
    }

    this.auth.login({ email: email.trim(), password }, recordar).subscribe({
      next: () => {
        this.auth.cargarPerfil().subscribe({
          next: () => this.finalizarSesion(),
          error: () => this.finalizarSesion(),
        });
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(extraerMensajeError(err));
      },
    });
  }

  private finalizarSesion(): void {
    this.cargando.set(false);
    this.toast.success('Bienvenido al Centro de Mando');
    this.router.navigateByUrl(this.destinoSeguro());
  }

  /** Solo se aceptan rutas internas para evitar redirecciones abiertas. */
  private destinoSeguro(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl') ?? '';
    return url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login') ? url : '/dashboard';
  }
}
