import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { extraerMensajeError } from '../../../core/util/error.util';
import { IconComponent, NombreIcono } from '../../../shared/components/icon/icon.component';
import { LogoComponent } from '../../../shared/components/logo/logo.component';
import { TextoAnimadoComponent } from '../../../shared/components/texto-animado/texto-animado.component';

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
  imports: [ReactiveFormsModule, IconComponent, LogoComponent, TextoAnimadoComponent],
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
    /* Entrada de la tarjeta del formulario: de borrosa a nítida */
    @keyframes tarjeta-entrar {
      from { opacity: 0; transform: translateY(18px) scale(0.97); filter: blur(14px); }
      to { opacity: 1; transform: none; filter: none; }
    }
    /* Cambio entre iniciar sesión y registrarse (dos nombres para poder reiniciarla) */
    @keyframes modo-a {
      from { opacity: 0; filter: blur(8px); transform: translateY(6px); }
      to { opacity: 1; filter: none; transform: none; }
    }
    @keyframes modo-b {
      from { opacity: 0; filter: blur(8px); transform: translateY(6px); }
      to { opacity: 1; filter: none; transform: none; }
    }
    /* Error: la tarjeta se sacude (dos nombres para poder repetirla) */
    @keyframes sacudir-a {
      10%, 90% { transform: translateX(-1px); }
      20%, 80% { transform: translateX(3px); }
      30%, 50%, 70% { transform: translateX(-6px); }
      40%, 60% { transform: translateX(6px); }
    }
    @keyframes sacudir-b {
      10%, 90% { transform: translateX(-1px); }
      20%, 80% { transform: translateX(3px); }
      30%, 50%, 70% { transform: translateX(-6px); }
      40%, 60% { transform: translateX(6px); }
    }
    @keyframes exito {
      0% { transform: scale(1); }
      40% { transform: scale(1.03); }
      100% { transform: scale(1); }
    }
    .tarjeta-entrar { animation: tarjeta-entrar 0.8s cubic-bezier(0.2, 0.75, 0.2, 1) 0.15s both; }
    .modo-login { animation: modo-a 0.45s cubic-bezier(0.2, 0.75, 0.2, 1) both; }
    .modo-registro { animation: modo-b 0.45s cubic-bezier(0.2, 0.75, 0.2, 1) both; }
    .sacudir-a { animation: sacudir-a 0.5s ease-in-out; }
    .sacudir-b { animation: sacudir-b 0.5s ease-in-out; }
    .btn-exito {
      background-image: linear-gradient(180deg, #34d399 0%, #059669 100%) !important;
      box-shadow: 0 1px 0 rgb(255 255 255 / 0.25) inset, 0 10px 26px -10px rgb(16 185 129 / 0.9) !important;
      animation: exito 0.45s ease-out;
    }
    /* Luz que sigue al cursor sobre la tarjeta del formulario */
    .luz {
      background: radial-gradient(420px circle at var(--mx, 50%) var(--my, 0%), rgb(129 140 248 / 0.16), transparent 45%);
      opacity: 0;
      transition: opacity 0.4s ease;
    }
    .tarjeta:hover .luz { opacity: 1; }
    .barra-ciclo { transition: width 0.8s cubic-bezier(0.2, 0.75, 0.2, 1); }
    .paso-ciclo { transition: background-color 0.4s ease, color 0.4s ease, box-shadow 0.4s ease; }
    @media (prefers-reduced-motion: reduce) {
      .luz { display: none; }
    }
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
              <app-texto-animado texto="Del reporte del fallo a la reparación verificada." [paso]="26" [inicio]="450" />
            </h1>
            <p class="mt-5 max-w-lg text-[15.5px] leading-relaxed text-slate-500">
              Inventario de infraestructura, incidencias y órdenes de mantenimiento en un solo lugar, con el historial de cada cambio.
            </p>
          </div>

          <!-- Ciclo de vida de una incidencia (demo en vivo: recorre los estados en bucle) -->
          <div class="card max-w-xl p-5" aria-hidden="true">
            @let estado = demo();
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <span class="code">INC-0042</span>
                <p class="mt-2 truncate text-[15px] font-semibold text-white">Switch de núcleo sin enlace</p>
                <p class="text-[12.5px] text-slate-500">Centro de datos, rack B3</p>
              </div>
              @for (e of [estado]; track e.etiqueta) {
                <span class="badge badge-sm shrink-0 animate-pop" [class]="e.badge">
                  <span class="size-1.5 rounded-full" [class]="e.punto"></span>{{ e.etiqueta }}
                </span>
              }
            </div>

            <div class="relative mt-6 grid grid-cols-4">
              <div class="absolute top-[17px] right-[12.5%] left-[12.5%] h-[2px] rounded-full bg-white/10"></div>
              <div
                class="barra-ciclo absolute top-[17px] left-[12.5%] h-[2px] rounded-full bg-gradient-to-r from-emerald-400 via-indigo-400 to-indigo-400"
                [style.width.%]="paso() * 25"
              ></div>
              @for (p of pasos; track p.etiqueta; let i = $index) {
                @let hecho = i < paso() || paso() === pasos.length - 1;
                <div class="relative flex flex-col items-center gap-2 text-center">
                  <span
                    class="paso-ciclo grid size-9 place-items-center rounded-full ring-1"
                    [class]="
                      hecho
                        ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/40'
                        : i === paso()
                          ? 'paso-actual bg-indigo-500 text-white ring-indigo-300/60'
                          : 'bg-white/[0.04] text-slate-400 ring-white/10'
                    "
                  >
                    @if (hecho) {
                      <app-icon nombre="check" [tamano]="16" class="girar-entrada" />
                    } @else {
                      <app-icon [nombre]="p.icono" [tamano]="16" />
                    }
                  </span>
                  <span class="text-[12px] leading-tight transition-colors duration-300" [class]="i <= paso() ? 'font-semibold text-slate-800' : 'text-slate-400'">{{ p.etiqueta }}</span>
                </div>
              }
            </div>

            <div class="mt-5 border-t border-white/10 pt-4">
              @for (e of [estado]; track e.etiqueta) {
                <div class="flex animate-aparecer items-center gap-3 text-[12.5px] text-slate-500">
                  <span class="grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-bold ring-1" [class]="e.avatar">{{ e.iniciales }}</span>
                  <span class="min-w-0 flex-1">{{ e.actor }} {{ e.accion }} <strong class="font-semibold text-slate-800">{{ e.detalle }}</strong></span>
                  <span class="shrink-0">{{ e.hace }}</span>
                </div>
              }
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

          <div
            #tarjeta
            class="tarjeta card tarjeta-entrar p-6 sm:p-8"
            [class.sacudir-a]="intentosFallidos() % 2 === 1"
            [class.sacudir-b]="intentosFallidos() > 0 && intentosFallidos() % 2 === 0"
            (pointermove)="moverLuz($event, tarjeta)"
          >
            <span class="luz pointer-events-none absolute inset-0 -z-1 rounded-[inherit]" aria-hidden="true"></span>
            <h2 class="text-[26px] font-semibold text-white">
              <app-texto-animado [texto]="modo() === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'" [paso]="40" [inicio]="modo() === 'login' ? 650 : 80" />
            </h2>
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
                class="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white/[0.09] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_4px_14px_-4px_rgb(0_0_0/0.5)] ring-1 ring-white/10 transition-transform duration-500 ease-[cubic-bezier(0.25,0.8,0.25,1)]"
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

            @if (esDemo) {
              <div class="mb-5">
                <p class="mb-2.5 text-[13px] text-slate-600">
                  {{ modo() === 'login' ? 'Es una demo: entra con un clic y prueba cada rol.' : 'Es una demo: la cuenta queda solo en este navegador y la contraseña no se guarda.' }}
                </p>
                @if (modo() === 'login') {
                  <div class="grid grid-cols-3 gap-2">
                    @for (c of cuentasDemo; track c.correo) {
                      <button type="button" class="btn btn-secondary" [disabled]="cargando() || exito()" (click)="entrarDemo(c.correo)">{{ c.rol }}</button>
                    }
                  </div>
                }
              </div>
            }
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

            <form class="space-y-4" [class]="modo() === 'login' ? 'modo-login' : 'modo-registro'" [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
              @if (modo() === 'registro') {
                <div class="animate-aparecer">
                  <label class="field-label" for="nombre">Nombre completo</label>
                  <div class="group relative">
                    <app-icon nombre="usuario" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-300" />
                    <input id="nombre" class="input h-12 pl-10" formControlName="nombre" autocomplete="name" placeholder="Adrián Vega" />
                  </div>
                  @if (campoInvalido('nombre')) {
                    <p class="error-text">Escribe tu nombre.</p>
                  }
                </div>
              }

              <div>
                <label class="field-label" for="email">Correo electrónico</label>
                <div class="group relative">
                  <app-icon nombre="correo" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-300" />
                  <input id="email" type="email" class="input h-12 pl-10" formControlName="email" placeholder="usuario@organizacion.com" autocomplete="username" />
                </div>
                @if (campoInvalido('email')) {
                  <p class="error-text">Ingresa un correo válido, por ejemplo nombre@empresa.com.</p>
                }
              </div>

              <div>
                <label class="field-label" for="password">Contraseña</label>
                <div class="group relative">
                  <app-icon nombre="candado" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-300" />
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
                  <div class="group relative">
                    <app-icon nombre="candado" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-300" />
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
                <div class="flex items-center justify-between pt-1">
                  <label class="flex cursor-pointer items-start gap-2.5 text-[13px] text-slate-600 select-none">
                    <input type="checkbox" formControlName="recordar" class="mt-0.5 size-4 cursor-pointer rounded accent-indigo-500" />
                    <span>Mantener la sesión iniciada</span>
                  </label>
                  <button type="button" class="text-[13px] font-semibold text-indigo-300 hover:text-indigo-200" (click)="olvidePassword()">
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              }

              <button type="submit" class="btn btn-primary !mt-6 h-12 w-full text-[14.5px]" [class.btn-exito]="exito()" [disabled]="cargando() || exito()">
                @if (exito()) {
                  <app-icon nombre="check" [tamano]="17" class="girar-entrada" />
                  Acceso concedido
                } @else if (cargando()) {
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

  readonly esDemo = environment.demo;
  readonly cuentasDemo = [
    { rol: 'Admin', correo: 'rquispe@fixora.edu.pe' },
    { rol: 'Técnico', correo: 'rsalinas@fixora.edu.pe' },
    { rol: 'Usuario', correo: 'jluna@fixora.edu.pe' },
  ];

  readonly anio = new Date().getFullYear();
  readonly modo = signal<Modo>('login');
  readonly cargando = signal(false);
  readonly verClave = signal(false);
  readonly error = signal('');
  readonly mensaje = signal(
    this.route.snapshot.queryParamMap.get('restablecida') === '1'
      ? 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.'
      : '',
  );
  /** Cuenta los envíos fallidos; cada uno reinicia la sacudida de la tarjeta. */
  readonly intentosFallidos = signal(0);
  /** Breve estado verde del botón antes de entrar a la app. */
  readonly exito = signal(false);

  /** Paso actual de la demo del ciclo de vida (0–3). */
  readonly paso = signal(0);
  private readonly estadosDemo = [
    {
      etiqueta: 'Reportada', badge: 'bg-red-50 text-red-700 ring-red-200', punto: 'bg-red-400',
      iniciales: 'LG', avatar: 'bg-sky-500/20 text-sky-200 ring-sky-400/30',
      actor: 'Luis Gómez', accion: 'reportó', detalle: 'la falla del enlace', hace: 'hace 2 h',
    },
    {
      etiqueta: 'Asignada', badge: 'bg-amber-50 text-amber-700 ring-amber-200', punto: 'bg-amber-400',
      iniciales: 'AT', avatar: 'bg-amber-500/20 text-amber-200 ring-amber-400/30',
      actor: 'Ana Torres', accion: 'asignó la incidencia a', detalle: 'Marta Ríos', hace: 'hace 1 h',
    },
    {
      etiqueta: 'En reparación', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200', punto: 'bg-indigo-400',
      iniciales: 'MR', avatar: 'bg-violet-500/20 text-violet-200 ring-violet-400/30',
      actor: 'Marta Ríos', accion: 'cambió el estado a', detalle: 'En reparación', hace: 'hace 12 min',
    },
    {
      etiqueta: 'Verificada', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', punto: 'bg-emerald-400',
      iniciales: 'AT', avatar: 'bg-amber-500/20 text-amber-200 ring-amber-400/30',
      actor: 'Ana Torres', accion: 'verificó', detalle: 'la reparación', hace: 'ahora',
    },
  ];
  readonly demo = computed(() => this.estadosDemo[this.paso()]);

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

  constructor() {
    // La demo avanza sola; con "reducir movimiento" se queda en "En reparación".
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.paso.set(2);
      return;
    }
    let enFinal = false;
    const id = setInterval(() => {
      // En "Verificada" espera un turno más antes de reiniciar el ciclo.
      if (this.paso() === this.estadosDemo.length - 1 && !enFinal) {
        enFinal = true;
        return;
      }
      enFinal = false;
      this.paso.update((n) => (n + 1) % this.estadosDemo.length);
    }, 2200);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  moverLuz(evento: PointerEvent, tarjeta: HTMLElement): void {
    const caja = tarjeta.getBoundingClientRect();
    tarjeta.style.setProperty('--mx', `${evento.clientX - caja.left}px`);
    tarjeta.style.setProperty('--my', `${evento.clientY - caja.top}px`);
  }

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

  /** La demo no comprueba contraseñas; el formulario exige una de 6 caracteres. */
  entrarDemo(correo: string): void {
    this.formulario.patchValue({ email: correo, password: 'demo-fixora' });
    this.enviar();
  }

  olvidePassword(): void {
    const email = this.formulario.controls.email.value.trim();
    if (!email || this.formulario.controls.email.invalid) {
      this.error.set('Ingresa tu correo electrónico primero para recuperar tu contraseña.');
      this.formulario.controls.email.markAsTouched();
      return;
    }

    this.error.set('');
    this.mensaje.set('');
    this.cargando.set(true);

    this.auth.recuperarPassword(email).subscribe({
      next: () => {
        this.cargando.set(false);
        if (this.esDemo) {
          // No hay correo que enviar: se abre la página a la que llevaría el enlace.
          this.router.navigate(['/restablecer'], { fragment: 'access_token=demo' });
          return;
        }
        this.mensaje.set(
          'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
        );
        this.toast.success('Revisa tu correo');
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(extraerMensajeError(err));
      },
    });
  }

  enviar(): void {
    this.error.set('');
    this.mensaje.set('');

    const { nombre, email, password, confirmar, recordar } = this.formulario.getRawValue();
    const registro = this.modo() === 'registro';

    if (this.formulario.invalid || (registro && confirmar !== password)) {
      this.formulario.markAllAsTouched();
      this.confirmacionTocada.set(true);
      this.intentosFallidos.update((n) => n + 1);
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
          this.intentosFallidos.update((n) => n + 1);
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
          this.intentosFallidos.update((n) => n + 1);
      },
    });
  }

  private finalizarSesion(): void {
    this.cargando.set(false);
    this.exito.set(true);
    // Un instante para ver la confirmación antes de la transición a la app.
    setTimeout(() => {
      this.toast.success('Bienvenido al Centro de Mando');
      this.router
        .navigateByUrl(this.destinoSeguro())
        // Si la vista no carga, el botón vuelve a estar disponible.
        .catch(() => this.exito.set(false));
    }, 550);
  }

  /** Solo se aceptan rutas internas para evitar redirecciones abiertas. */
  private destinoSeguro(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl') ?? '';
    return url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login') ? url : '/dashboard';
  }
}
