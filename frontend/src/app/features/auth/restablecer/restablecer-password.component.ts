import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { extraerMensajeError } from '../../../core/util/error.util';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { LogoComponent } from '../../../shared/components/logo/logo.component';

/**
 * Página a la que Supabase redirige tras el correo de recuperación. El enlace
 * incluye el access token en el fragmento de la URL (#access_token=...), que
 * se envía al backend para cambiar la contraseña.
 */
@Component({
  selector: 'app-restablecer-password',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, LogoComponent],
  template: `
    <div class="tema-oscuro fondo-app relative min-h-dvh overflow-hidden text-slate-900">
      <div class="pointer-events-none absolute inset-0" aria-hidden="true">
        <div class="absolute -top-40 left-[8%] size-[560px] rounded-full bg-indigo-600/30 blur-[120px]"></div>
        <div class="absolute top-[30%] -right-40 size-[520px] rounded-full bg-violet-600/25 blur-[120px]"></div>
        <div class="absolute -bottom-48 left-[30%] size-[480px] rounded-full bg-blue-600/20 blur-[120px]"></div>
      </div>

      <div class="relative z-10 mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-4 py-10">
        <div class="mb-8 flex justify-center">
          <app-logo [tamano]="40" variante="oscuro" [conTexto]="true" />
        </div>

        <div class="card p-6 sm:p-8">
          <h1 class="text-[26px] font-semibold text-white">Nueva contraseña</h1>
          <p class="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
            Define una contraseña nueva para volver a acceder al Centro de Mando.
          </p>

          @if (error()) {
            <div class="mt-5 flex items-start gap-2.5 rounded-xl bg-red-50 p-3.5 text-[13px] text-red-700 ring-1 ring-red-200" role="alert">
              <app-icon nombre="alerta" [tamano]="16" class="mt-px shrink-0" />
              <p>{{ error() }}</p>
            </div>
          }

          @if (exito()) {
            <div class="mt-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-[13px] text-emerald-700 ring-1 ring-emerald-200" role="status">
              <app-icon nombre="check" [tamano]="16" class="mt-px shrink-0" />
              <p>Contraseña actualizada. Te llevamos al inicio de sesión…</p>
            </div>
          }

          @if (enlaceValido() && !exito()) {
            <form class="mt-6 space-y-4" [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
              <div>
                <label class="field-label" for="password">Contraseña</label>
                <div class="group relative">
                  <app-icon nombre="candado" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-300" />
                  <input
                    id="password"
                    [type]="mostrarClave() ? 'text' : 'password'"
                    class="input h-12 pr-11 pl-10"
                    formControlName="password"
                    placeholder="••••••••"
                    autocomplete="new-password"
                  />
                  <button
                    type="button"
                    class="btn-icon absolute top-1/2 right-2 -translate-y-1/2"
                    (click)="mostrarClave.set(!mostrarClave())"
                    [attr.aria-label]="mostrarClave() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  >
                    <app-icon [nombre]="mostrarClave() ? 'ocultar' : 'ver'" [tamano]="17" />
                  </button>
                </div>
                @if (campoInvalido('password')) {
                  <p class="error-text">La contraseña necesita al menos 6 caracteres.</p>
                }
              </div>

              <div>
                <label class="field-label" for="confirmar">Repite la contraseña</label>
                <div class="group relative">
                  <app-icon nombre="candado" [tamano]="17" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-300" />
                  <input
                    id="confirmar"
                    [type]="mostrarClave() ? 'text' : 'password'"
                    class="input h-12 pl-10"
                    [class.!ring-red-400]="noCoinciden()"
                    formControlName="confirmar"
                    placeholder="••••••••"
                    autocomplete="new-password"
                  />
                </div>
                @if (noCoinciden()) {
                  <p class="error-text">Las contraseñas no coinciden.</p>
                }
              </div>

              <button type="submit" class="btn btn-primary !mt-6 h-12 w-full text-[14.5px]" [disabled]="cargando()">
                @if (cargando()) {
                  <span class="spinner"></span>
                  Actualizando…
                } @else {
                  Guardar contraseña
                  <app-icon nombre="flecha" [tamano]="16" />
                }
              </button>
            </form>
          }

          <p class="mt-6 text-center text-[13px] text-slate-500">
            <a routerLink="/login" class="font-semibold text-indigo-300 hover:text-indigo-200">
              Volver al inicio de sesión
            </a>
          </p>
        </div>

        <p class="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <app-icon nombre="candado" [tamano]="12" /> Conexión protegida. FIXORA © {{ anio }}
        </p>
      </div>
    </div>
  `,
})
export class RestablecerPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly anio = new Date().getFullYear();
  readonly cargando = signal(false);
  readonly exito = signal(false);
  readonly mostrarClave = signal(false);

  private readonly enlace = this.leerEnlace();
  private readonly token = signal<string | null>(this.enlace.token);

  readonly error = signal(this.enlace.error);
  readonly enlaceValido = computed(() => !!this.token());

  readonly formulario = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmar: ['', [Validators.required]],
  });

  readonly noCoinciden = computed(() => {
    const { password, confirmar } = this.formulario.getRawValue();
    return !!confirmar && password !== confirmar;
  });

  /** Extrae el token del fragmento y lo borra de la barra de direcciones. */
  private leerEnlace(): { token: string | null; error: string } {
    const params = new URLSearchParams(this.route.snapshot.fragment ?? '');
    const descripcionError = params.get('error_description') ?? params.get('error');

    if (descripcionError) {
      return { token: null, error: descripcionError };
    }

    const token = params.get('access_token') ?? this.route.snapshot.queryParamMap.get('access_token');
    if (!token) {
      return {
        token: null,
        error: 'El enlace no es válido o ya expiró. Solicita uno nuevo desde el inicio de sesión.',
      };
    }

    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {
      // Si el navegador no lo permite, el token seguirá en la URL pero no se persiste.
    }

    return { token, error: '' };
  }

  campoInvalido(campo: 'password' | 'confirmar'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  enviar(): void {
    const token = this.token();
    if (!token || this.cargando()) {
      return;
    }

    this.error.set('');
    if (this.formulario.invalid || this.noCoinciden()) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.auth.restablecerPassword(token, this.formulario.getRawValue().password).subscribe({
      next: () => {
        this.cargando.set(false);
        this.exito.set(true);
        this.formulario.disable();
        this.toast.success('Contraseña actualizada');
        setTimeout(
          () => this.router.navigate(['/login'], { queryParams: { restablecida: '1' } }),
          1800,
        );
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(extraerMensajeError(err));
      },
    });
  }
}
