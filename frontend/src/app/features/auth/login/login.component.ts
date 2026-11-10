import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { extraerMensajeError } from '../../../core/util/error.util';
import { IconComponent, NombreIcono } from '../../../shared/components/icon/icon.component';
import { LogoComponent } from '../../../shared/components/logo/logo.component';

type Modo = 'login' | 'registro';

const NIVELES_CLAVE = [
  { etiqueta: 'Muy débil', color: 'bg-red-500' },
  { etiqueta: 'Débil', color: 'bg-red-500' },
  { etiqueta: 'Aceptable', color: 'bg-amber-500' },
  { etiqueta: 'Buena', color: 'bg-emerald-500' },
  { etiqueta: 'Fuerte', color: 'bg-emerald-500' },
];

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, IconComponent, LogoComponent],
  styles: `
    @keyframes llenar {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }
    @keyframes latido {
      0%, 100% { box-shadow: 0 0 0 0 rgb(129 140 248 / 0.55); }
      60% { box-shadow: 0 0 0 10px rgb(129 140 248 / 0); }
    }
    @keyframes nucleo {
      0%, 100% { opacity: 0.55; transform: scale(1); }
      50% { opacity: 1; transform: scale(1.08); }
    }
    .progreso { transform-origin: left; animation: llenar 1.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.4s both; }
    .paso-actual { animation: latido 2.4s ease-out 2s infinite; }
    .brillo-nucleo { animation: nucleo 4s ease-in-out infinite; }
  `,
  template: `
    <div class="tema-oscuro fondo-app relative min-h-dvh overflow-hidden text-slate-900">
      <!-- Escena: aurora, retícula y el cubo del logo como objeto de vidrio -->
      <div class="pointer-events-none absolute inset-0" aria-hidden="true">
        <div class="absolute -top-40 left-[8%] size-[560px] animate-[deriva_26s_ease-in-out_infinite_alternate] rounded-full bg-indigo-600/30 blur-[120px]"></div>
        <div class="absolute top-[30%] -right-40 size-[520px] animate-[deriva_32s_ease-in-out_infinite_alternate-reverse] rounded-full bg-violet-600/25 blur-[120px]"></div>
        <div class="absolute -bottom-48 left-[30%] size-[480px] rounded-full bg-blue-600/20 blur-[120px]"></div>
        <div
          class="absolute inset-0 bg-[linear-gradient(rgb(148_163_214/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(148_163_214/0.07)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_35%_40%,#000_20%,transparent_75%)]"
        ></div>
        <!-- Cubo grande -->
        <div class="absolute top-1/2 left-[34%] hidden -translate-x-1/2 -translate-y-1/2 lg:block">
          <div class="brillo-nucleo absolute top-1/2 left-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/20 blur-3xl"></div>
          <svg viewBox="0 0 64 64" class="flotar relative size-[520px] opacity-[0.16]">
            <polygon points="32,4 56,18 32,32 8,18" fill="#a5b4fc" />
            <polygon points="8,18 32,32 32,60 8,46" fill="#6366f1" />
            <polygon points="56,18 56,46 32,60 32,32" fill="#4338ca" />
            <polygon points="32,4 56,18 32,32 8,18" fill="none" stroke="#c7d2fe" stroke-width="0.25" />
            <polyline points="8,18 8,46 32,60 56,46 56,18" fill="none" stroke="#c7d2fe" stroke-width="0.25" />
            <line x1="32" y1="32" x2="32" y2="60" stroke="#c7d2fe" stroke-width="0.25" />
          </svg>
        </div>
      </div>

      <div class="relative z-10 mx-auto grid min-h-dvh w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16 lg:px-12">
        <!-- Marca y producto -->
        <section class="escalonar hidden flex-col gap-10 lg:flex">
          <app-logo [tamano]="44" variante="oscuro" [conTexto]="true" />

          <div>
            <h1 class="max-w-xl text-[44px] leading-[1.06] font-semibold tracking-[-0.03em] text-white xl:text-[54px]">
              Del reporte del fallo a la reparación verificada.
            </h1>
            <p class="mt-5 max-w-lg text-[15.5px] leading-relaxed text-slate-500">
              Inventario de infraestructura, incidencias y órdenes de mantenimiento en un solo lugar, con el historial de cada cambio.
            </p>
          </div>

          <!-- Ciclo de vida de una incidencia (ilustrativo) -->
          <div class="card max-w-xl p-5" aria-hidden="true">
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <span class="code">INC-0042</span>
                <p class="mt-2 truncate text-[15px] font-semibold text-white">Switch de núcleo sin enlace</p>
                <p class="text-[12.5px] text-slate-500">Centro de datos, rack B3</p>
              </div>
              <span class="badge badge-sm shrink-0 bg-indigo-50 text-indigo-700 ring-indigo-200">
                <span class="size-1.5 rounded-full bg-indigo-400"></span>En reparación
              </span>
            </div>

            <div class="relative mt-6 grid grid-cols-4">
              <div class="absolute top-[17px] right-[12.5%] left-[12.5%] h-[2px] rounded-full bg-white/10"></div>
              <div class="progreso absolute top-[17px] left-[12.5%] h-[2px] w-[50%] rounded-full bg-gradient-to-r from-emerald-400 via-indigo-400 to-indigo-400"></div>
              @for (p of pasos; track p.etiqueta; let i = $index) {
                <div class="relative flex flex-col items-center gap-2 text-center">
                  <span
                    class="grid size-9 place-items-center rounded-full ring-1"
                    [class]="
                      i < 2
                        ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/40'
                        : i === 2
                          ? 'paso-actual bg-indigo-500 text-white ring-indigo-300/60'
                          : 'bg-white/[0.04] text-slate-400 ring-white/10'
                    "
                  >
                    <app-icon [nombre]="i < 2 ? 'check' : p.icono" [tamano]="16" />
                  </span>
                  <span class="text-[12px] leading-tight" [class]="i <= 2 ? 'font-semibold text-slate-800' : 'text-slate-400'">{{ p.etiqueta }}</span>
                </div>
              }
            </div>

            <div class="mt-5 flex items-center gap-3 border-t border-white/10 pt-4 text-[12.5px] text-slate-500">
              <span class="grid size-7 place-items-center rounded-full bg-violet-500/20 text-[10px] font-bold text-violet-200 ring-1 ring-violet-400/30">MR</span>
              <span class="min-w-0 flex-1">Marta Ríos cambió el estado a <strong class="font-semibold text-slate-800">En reparación</strong></span>
              <span class="shrink-0">hace 12 min</span>
            </div>
          </div>

          <ul class="flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] text-slate-500">
            <li class="flex items-center gap-1.5"><app-icon nombre="candado" [tamano]="14" class="text-indigo-300" /> Sesión cifrada con JWT</li>
            <li class="flex items-center gap-1.5"><app-icon nombre="escudo" [tamano]="14" class="text-indigo-300" /> Permisos por rol</li>
            <li class="flex items-center gap-1.5"><app-icon nombre="historial" [tamano]="14" class="text-indigo-300" /> Historial auditable</li>
          </ul>
        </section>

        <!-- Formulario -->
        <section class="mx-auto w-full max-w-[440px]">
          <div class="mb-8 flex justify-center lg:hidden">
            <app-logo [tamano]="40" variante="oscuro" [conTexto]="true" />
          </div>

          <div class="card animate-pop p-6 sm:p-8">
            <h2 class="text-[26px] font-semibold text-white">{{ modo() === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta' }}</h2>
            <p class="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
              {{
                modo() === 'login'
                  ? 'Ingresa con tu correo corporativo para acceder al Centro de Mando.'
                  : 'Tu cuenta empieza con rol Usuario. Un administrador puede ampliar tus permisos.'
              }}
            </p>

            <!-- Selector de modo con indicador deslizante -->
            <div class="relative my-6 grid grid-cols-2 rounded-xl bg-white/[0.04] p-1 ring-1 ring-white/10" role="tablist" aria-label="Acceso">
              <span
                class="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white/[0.09] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_4px_14px_-4px_rgb(0_0_0/0.5)] ring-1 ring-white/10 transition-transform duration-300 ease-out"
                [class.translate-x-full]="modo() === 'registro'"
                aria-hidden="true"
              ></span>
              <button
                type="button"
                role="tab"
                class="relative h-9 rounded-lg text-[13.5px] font-semibold transition-colors"
                [class]="modo() === 'login' ? 'text-white' : 'text-slate-500 hover:text-slate-800'"
                [attr.aria-selected]="modo() === 'login'"
                (click)="cambiarModo('login')"
              >Iniciar sesión</button>
              <button
                type="button"
                role="tab"
                class="relative h-9 rounded-lg text-[13.5px] font-semibold transition-colors"
                [class]="modo() === 'registro' ? 'text-white' : 'text-slate-500 hover:text-slate-800'"
                [attr.aria-selected]="modo() === 'registro'"
                (click)="cambiarModo('registro')"
              >Registrarse</button>
            </div>

            @if (aviso(); as a) {
              <div class="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-[13px] text-amber-800 ring-1 ring-amber-200" role="status">
                <app-icon nombre="reloj" [tamano]="16" class="mt-px shrink-0" />
                <p>{{ a }}</p>
              </div>
            }
            @if (error()) {
              <div class="mb-4 flex items-start gap-2.5 rounded-xl bg-red-50 p-3.5 text-[13px] text-red-700 ring-1 ring-red-200" role="alert">
                <app-icon nombre="alerta" [tamano]="16" class="mt-px shrink-0" />
                <p>{{ error() }}</p>
              </div>
            }
            @if (mensaje()) {
              <div class="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-[13px] text-emerald-700 ring-1 ring-emerald-200" role="status">
                <app-icon nombre="check" [tamano]="16" class="mt-px shrink-0" />
                <p>{{ mensaje() }}</p>
              </div>
            }

            <form class="space-y-4" [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
              @if (modo() === 'registro') {
                <div class="animate-aparecer">
                  <label class="field-label" for="nombre">Nombre completo</label>
                  <div class="relative">
                    <app-icon nombre="usuario" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                    <input id="nombre" class="input h-12 pl-10" formControlName="nombre" autocomplete="name" placeholder="Adrián Vega" />
                  </div>
                  @if (campoInvalido('nombre')) {
                    <p class="error-text">Escribe tu nombre.</p>
                  }
                </div>
              }

              <div>
                <label class="field-label" for="email">Correo electrónico</label>
                <div class="relative">
                  <app-icon nombre="correo" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                  <input id="email" type="email" class="input h-12 pl-10" formControlName="email" placeholder="usuario@organizacion.com" autocomplete="username" />
                </div>
                @if (campoInvalido('email')) {
                  <p class="error-text">Ingresa un correo válido, por ejemplo nombre@empresa.com.</p>
                }
              </div>

              <div>
                <label class="field-label" for="password">Contraseña</label>
                <div class="relative">
                  <app-icon nombre="candado" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    [type]="verClave() ? 'text' : 'password'"
                    class="input h-12 pr-11 pl-10"
                    formControlName="password"
                    placeholder="••••••••"
                    [autocomplete]="modo() === 'login' ? 'current-password' : 'new-password'"
                  />
                  <button
                    type="button"
                    class="btn-icon absolute top-1/2 right-2 -translate-y-1/2"
                    (click)="verClave.set(!verClave())"
                    [attr.aria-label]="verClave() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  >
                    <app-icon [nombre]="verClave() ? 'ocultar' : 'ver'" [tamano]="17" />
                  </button>
                </div>
                @if (campoInvalido('password')) {
                  <p class="error-text">La contraseña necesita al menos 6 caracteres.</p>
                }
                @if (modo() === 'registro' && clave()) {
                  <div class="mt-2.5 flex items-center gap-3" aria-live="polite">
                    <div class="flex flex-1 gap-1" aria-hidden="true">
                      @for (n of [1, 2, 3, 4]; track n) {
                        <span class="h-1 flex-1 rounded-full transition-colors duration-300" [class]="fuerza().puntos >= n ? fuerza().color : 'bg-white/10'"></span>
                      }
                    </div>
                    <span class="w-20 text-right text-xs text-slate-500">{{ fuerza().etiqueta }}</span>
                  </div>
                }
              </div>

              @if (modo() === 'registro') {
                <div class="animate-aparecer">
                  <label class="field-label" for="confirmar">Repite la contraseña</label>
                  <div class="relative">
                    <app-icon nombre="candado" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="confirmar"
                      [type]="verClave() ? 'text' : 'password'"
                      class="input h-12 pl-10"
                      [class.!ring-red-400]="noCoinciden()"
                      formControlName="confirmar"
                      placeholder="••••••••"
                      autocomplete="new-password"
                    />
                    @if (confirmacion() && !noCoinciden()) {
                      <app-icon nombre="check" [tamano]="17" class="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-emerald-400" />
                    }
                  </div>
                  @if (noCoinciden()) {
                    <p class="error-text">Las contraseñas no coinciden.</p>
                  }
                </div>
              }

              @if (modo() === 'login') {
                <label class="flex cursor-pointer items-start gap-2.5 pt-1 text-[13px] text-slate-600 select-none">
                  <input type="checkbox" formControlName="recordar" class="mt-0.5 size-4 cursor-pointer rounded accent-indigo-500" />
                  <span>
                    Mantener la sesión iniciada en este equipo
                    <span class="block text-[11.5px] text-slate-400">Si no lo marcas, la sesión se cierra al cerrar la pestaña.</span>
                  </span>
                </label>
              }

              <button type="submit" class="btn btn-primary !mt-6 h-12 w-full text-[14.5px]" [disabled]="cargando()">
                @if (cargando()) {
                  <span class="spinner"></span>
                  {{ modo() === 'login' ? 'Ingresando…' : 'Creando cuenta…' }}
                } @else {
                  {{ modo() === 'login' ? 'Ingresar al Centro de Mando' : 'Crear cuenta' }}
                  <app-icon nombre="flecha" [tamano]="16" />
                }
              </button>
            </form>

            <p class="mt-6 text-center text-[13px] text-slate-500">
              @if (modo() === 'login') {
                ¿Aún no tienes cuenta?
                <button type="button" class="font-semibold text-indigo-300 hover:text-indigo-200" (click)="cambiarModo('registro')">Regístrate</button>
              } @else {
                ¿Ya tienes cuenta?
                <button type="button" class="font-semibold text-indigo-300 hover:text-indigo-200" (click)="cambiarModo('login')">Inicia sesión</button>
              }
            </p>
          </div>

          <p class="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <app-icon nombre="candado" [tamano]="12" /> Conexión protegida. FIXORA © {{ anio }}
          </p>
        </section>
      </div>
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

  /** Ciclo de vida que ilustra el panel de marca. */
  readonly pasos: { icono: NombreIcono; etiqueta: string }[] = [
    { icono: 'alerta', etiqueta: 'Reportada' },
    { icono: 'usuario', etiqueta: 'Asignada' },
    { icono: 'llave', etiqueta: 'En reparación' },
    { icono: 'escudo', etiqueta: 'Verificada' },
  ];

  readonly formulario = this.fb.nonNullable.group({
    nombre: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmar: [''],
    recordar: [false],
  });

  readonly clave = toSignal(this.formulario.controls.password.valueChanges, { initialValue: '' });
  readonly confirmacion = toSignal(this.formulario.controls.confirmar.valueChanges, { initialValue: '' });
  private readonly confirmacionTocada = signal(false);

  readonly noCoinciden = computed(
    () =>
      this.modo() === 'registro' &&
      !!this.confirmacion() &&
      (this.confirmacionTocada() || this.confirmacion().length >= this.clave().length) &&
      this.confirmacion() !== this.clave(),
  );

  /** Puntuación 0–4 según longitud y variedad de caracteres. */
  readonly fuerza = computed(() => {
    const c = this.clave();
    let puntos = 0;
    if (c.length >= 8) puntos++;
    if (/[a-z]/.test(c) && /[A-Z]/.test(c)) puntos++;
    if (/\d/.test(c)) puntos++;
    if (/[^A-Za-z0-9]/.test(c) || c.length >= 12) puntos++;
    if (c.length < 6) puntos = Math.min(puntos, 1);
    return { puntos, ...NIVELES_CLAVE[puntos] };
  });

  campoInvalido(campo: 'nombre' | 'email' | 'password'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  cambiarModo(modo: Modo): void {
    this.modo.set(modo);
    this.error.set('');
    this.mensaje.set('');
    this.confirmacionTocada.set(false);
    this.formulario.controls.confirmar.reset('');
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

    const { nombre, email, password, confirmar, recordar } = this.formulario.getRawValue();
    const registro = this.modo() === 'registro';

    if (this.formulario.invalid || (registro && confirmar !== password)) {
      this.formulario.markAllAsTouched();
      this.confirmacionTocada.set(true);
      if (registro && !confirmar) {
        this.error.set('Repite la contraseña para confirmarla.');
      }
      return;
    }

    this.aviso.set('');
    this.cargando.set(true);

    if (registro) {
      this.auth.register({ nombre: nombre.trim(), email: email.trim(), password }).subscribe({
        next: () => {
          this.cargando.set(false);
          this.cambiarModo('login');
          this.formulario.controls.password.reset('');
          this.mensaje.set('Cuenta creada. Ahora inicia sesión con tus credenciales.');
          this.toast.success('Cuenta creada');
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
