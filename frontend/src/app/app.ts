import { Component, inject } from '@angular/core';
import { TemaService } from './core/services/tema.service';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastContainerComponent],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  /** Se instancia al arrancar para aplicar el tema y la densidad guardados. */
  private readonly tema = inject(TemaService);
}
