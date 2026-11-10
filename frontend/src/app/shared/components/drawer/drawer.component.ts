import { Component, HostListener, computed, input, output } from '@angular/core';
import { Tono, tono } from '../../../core/util/constantes';
import { IconComponent, NombreIcono } from '../icon/icon.component';

/** Panel lateral para ver el detalle de un registro sin salir de la lista. */
@Component({
  selector: 'app-drawer',
  imports: [IconComponent],
  template: `
    @if (abierto()) {
      <div class="fixed inset-0 z-40 animate-fade-in bg-navy-950/40 backdrop-blur-[3px]" (click)="cerrar.emit()"></div>
      <aside
        class="panel-vidrio fixed inset-y-0 right-0 z-40 flex w-full max-w-xl animate-slide-in flex-col border-l border-slate-300/40 shadow-2xl"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="titulo()"
      >
        <header class="flex items-start gap-3.5 border-b border-slate-300/40 px-6 py-5">
          <span class="grid size-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset" [class]="clases().tile">
            <app-icon [nombre]="icono()" [tamano]="21" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="mb-1 flex flex-wrap items-center gap-2">
              @if (codigo()) {
                <span class="code">{{ codigo() }}</span>
              }
              <ng-content select="[cabecera]" />
            </div>
            <h2 class="text-[17px] font-semibold text-slate-900">{{ titulo() }}</h2>
            @if (subtitulo()) {
              <p class="mt-0.5 text-[13px] text-slate-500">{{ subtitulo() }}</p>
            }
          </div>
          <button type="button" class="btn-icon -mr-2" aria-label="Cerrar" (click)="cerrar.emit()">
            <app-icon nombre="cerrar" />
          </button>
        </header>
        <div class="flex-1 overflow-y-auto px-6 pt-5 pb-8">
          <ng-content />
        </div>
        <footer class="flex justify-end gap-2 border-t border-slate-300/40 bg-slate-500/5 px-6 py-3.5">
          <ng-content select="[pie]" />
        </footer>
      </aside>
    }
  `,
})
export class DrawerComponent {
  readonly abierto = input(false);
  readonly titulo = input('');
  readonly subtitulo = input('');
  readonly codigo = input('');
  readonly icono = input<NombreIcono>('info');
  readonly tono = input<Tono>('azul');
  readonly cerrar = output<void>();

  readonly clases = computed(() => tono(this.tono()));

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.abierto()) {
      this.cerrar.emit();
    }
  }
}

/** Título de sección dentro del drawer. */
export const TITULO_SECCION = 'mt-7 mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900';
