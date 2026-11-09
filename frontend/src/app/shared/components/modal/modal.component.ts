import { Component, HostListener, computed, input, output } from '@angular/core';
import { Tono, tono } from '../../../core/util/constantes';
import { IconComponent, NombreIcono } from '../icon/icon.component';

/**
 * Modal del sistema de diseño. El pie lo define cada formulario
 * (dentro del <form>) usando las clases de `PIE_MODAL`.
 */
@Component({
  selector: 'app-modal',
  imports: [IconComponent],
  template: `
    @if (abierto()) {
      <div
        class="fixed inset-0 z-50 flex animate-fade-in items-start justify-center overflow-y-auto bg-navy-950/50 px-4 pt-[6vh] pb-6 backdrop-blur-[3px]"
        (click)="onBackdrop($event)"
      >
        <div
          class="relative w-full animate-pop overflow-hidden rounded-2xl bg-superficie shadow-2xl ring-1 ring-slate-900/5"
          [class]="ancho()"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="titulo()"
        >
          <div class="h-1 bg-gradient-to-r from-indigo-600 to-violet-500"></div>
          <header class="flex items-start gap-3.5 border-b border-slate-200 px-5 py-4 sm:px-6">
            <span class="grid size-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset" [class]="clases().tile">
              <app-icon [nombre]="icono()" [tamano]="21" />
            </span>
            <div class="min-w-0 flex-1">
              <h2 class="flex flex-wrap items-center gap-2 text-lg font-bold text-slate-900">
                {{ titulo() }}
                @if (codigo()) {
                  <span class="code">{{ codigo() }}</span>
                }
                @if (etiqueta()) {
                  <span class="badge badge-sm bg-amber-50 text-amber-700 ring-amber-200">
                    <span class="size-1.5 rounded-full bg-amber-500"></span>{{ etiqueta() }}
                  </span>
                }
              </h2>
              @if (subtitulo()) {
                <p class="mt-0.5 text-[13px] text-slate-500">{{ subtitulo() }}</p>
              }
            </div>
            <button type="button" class="btn-icon -mt-1 -mr-2" aria-label="Cerrar" (click)="cerrar.emit()">
              <app-icon nombre="cerrar" />
            </button>
          </header>
          <div class="px-5 pt-5 pb-6 sm:px-6">
            <ng-content />
          </div>
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly abierto = input(false);
  readonly titulo = input('');
  readonly subtitulo = input('');
  readonly icono = input<NombreIcono>('editar');
  readonly tono = input<Tono>('azul');
  readonly codigo = input('');
  readonly etiqueta = input('');
  readonly tamano = input<'md' | 'lg' | 'xl'>('md');
  readonly cerrar = output<void>();

  readonly clases = computed(() => tono(this.tono()));
  readonly ancho = computed(() => ({ md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' })[this.tamano()]);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.abierto()) {
      this.cerrar.emit();
    }
  }

  onBackdrop(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.cerrar.emit();
    }
  }
}

/** Clases del pie de los formularios dentro del modal. */
export const PIE_MODAL =
  '-mx-5 -mb-6 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:-mx-6 sm:px-6';
