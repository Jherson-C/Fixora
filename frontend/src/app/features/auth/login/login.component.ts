import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { extraerMensajeError } from '../../../core/util/error.util';

type Modo = 'login' | 'registro';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixora-login">
      <!-- Panel de marca -->
      <section class="fixora-login-marca d-none d-lg-flex flex-column justify-content-between">
        <div>
          <div class="d-flex align-items-center gap-2 mb-5">
            <span class="fixora-brand-logo fixora-brand-logo--lg">F</span>
            <div>
              <div class="fw-bold fs-5 lh-1">FIXORA</div>
              <small class="text-uppercase" style="font-size: 0.65rem; letter-spacing: 0.14em">
                Plataforma de operaciones
              </small>
            </div>
          </div>

          <span class="badge fixora-pill mb-3">Gestión de incidencias y mantenimiento</span>
          <h1 class="display-5 fw-bold lh-1 mb-3">
            Supervisión y control de<br />incidencias y mantenimiento<br />de infraestructura.
          </h1>
          <p class="text-white-50 mb-4" style="max-width: 30rem">
            Centraliza el registro de incidencias, la asignación de técnicos y el seguimiento de
            los mantenimientos de la infraestructura tecnológica de tu organización.
          </p>

          <div class="row g-3" style="max-width: 34rem">
            <div class="col-4">
              <div class="fixora-metrica">
                <small class="text-white-50">Inventario</small>
                <div class="h4 mb-0 fw-bold">Centralizado</div>
              </div>
            </div>
            <div class="col-4">
              <div class="fixora-metrica">
                <small class="text-white-50">Incidencias</small>
                <div class="h4 mb-0 fw-bold">Trazables</div>
              </div>
            </div>
            <div class="col-4">
              <div class="fixora-metrica">
                <small class="text-white-50">Accesos</small>
                <div class="h4 mb-0 fw-bold">Por roles</div>
              </div>
            </div>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-4 small text-white-50 pt-4">
          <span>• Autenticación con token</span>
          <span>• Roles y permisos</span>
          <span>• Historial de cambios</span>
        </div>
      </section>

      <!-- Formulario -->
      <section class="fixora-login-form d-flex align-items-center justify-content-center">
        <div class="w-100" style="max-width: 26rem">
          <div class="d-flex align-items-center gap-2 mb-4 d-lg-none">
            <span class="fixora-brand-logo">F</span>
            <span class="fw-bold fs-5">FIXORA</span>
          </div>

          <h2 class="h3 fw-bold mb-1">
            {{ modo() === 'login' ? 'Acceso al Centro de Mando' : 'Crear cuenta corporativa' }}
          </h2>
          <p class="text-muted mb-4">
            {{
              modo() === 'login'
                ? 'Ingresa con tus credenciales de infraestructura.'
                : 'Registra un nuevo operador para la plataforma.'
            }}
          </p>

          @if (error()) {
            <div class="alert alert-danger py-2" role="alert">{{ error() }}</div>
          }
          @if (mensaje()) {
            <div class="alert alert-success py-2" role="alert">{{ mensaje() }}</div>
          }

          <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
            @if (modo() === 'registro') {
              <div class="mb-3">
                <label class="form-label fw-semibold" for="nombre">Nombre completo *</label>
                <input
                  id="nombre"
                  type="text"
                  class="form-control form-control-lg"
                  formControlName="nombre"
                  placeholder="Adrián Vega"
                />
                @if (campoInvalido('nombre')) {
                  <small class="text-danger">El nombre es obligatorio.</small>
                }
              </div>
            }

            <div class="mb-3">
              <label class="form-label fw-semibold" for="email">Correo corporativo *</label>
              <input
                id="email"
                type="email"
                class="form-control form-control-lg"
                formControlName="email"
                placeholder="usuario@organizacion.com"
                autocomplete="username"
              />
              @if (campoInvalido('email')) {
                <small class="text-danger">Ingresa un correo válido.</small>
              }
            </div>

            <div class="mb-3">
              <label class="form-label fw-semibold" for="password">Contraseña *</label>
              <div class="input-group input-group-lg">
                <input
                  id="password"
                  [type]="verClave() ? 'text' : 'password'"
                  class="form-control"
                  formControlName="password"
                  placeholder="••••••••••••"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  (click)="verClave.set(!verClave())"
                  [attr.aria-label]="verClave() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                >
                  {{ verClave() ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
              @if (campoInvalido('password')) {
                <small class="text-danger">La contraseña debe tener al menos 6 caracteres.</small>
              }
            </div>

            <button
              type="submit"
              class="btn btn-primary btn-lg w-100 fw-semibold"
              [disabled]="cargando()"
            >
              @if (cargando()) {
                <span class="spinner-border spinner-border-sm me-2"></span>
              }
              {{ modo() === 'login' ? 'Ingresar al Centro de Mando →' : 'Crear cuenta →' }}
            </button>
          </form>

          <div class="text-center mt-3">
            @if (modo() === 'login') {
              <span class="text-muted">¿No tienes cuenta? </span>
              <a href="javascript:void(0)" (click)="cambiarModo('registro')">Regístrate</a>
            } @else {
              <span class="text-muted">¿Ya tienes cuenta? </span>
              <a href="javascript:void(0)" (click)="cambiarModo('login')">Inicia sesión</a>
            }
          </div>

          <p class="text-center text-muted small mt-4 mb-0">
            Acceso protegido con autenticación y control por roles.
          </p>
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

  readonly modo = signal<Modo>('login');
  readonly cargando = signal(false);
  readonly verClave = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');

  readonly formulario = this.fb.nonNullable.group({
    nombre: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  campoInvalido(campo: 'nombre' | 'email' | 'password'): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  cambiarModo(modo: Modo): void {
    this.modo.set(modo);
    this.error.set('');
    this.mensaje.set('');
    const nombre = this.formulario.get('nombre');
    if (modo === 'registro') {
      nombre?.setValidators([Validators.required]);
    } else {
      nombre?.clearValidators();
    }
    nombre?.updateValueAndValidity();
  }

  enviar(): void {
    this.error.set('');
    this.mensaje.set('');

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { nombre, email, password } = this.formulario.getRawValue();
    this.cargando.set(true);

    if (this.modo() === 'registro') {
      this.auth.register({ nombre, email, password }).subscribe({
        next: () => {
          this.cargando.set(false);
          this.cambiarModo('login');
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

    this.auth.login({ email, password }).subscribe({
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
    this.router.navigate(['/dashboard']);
  }
}
