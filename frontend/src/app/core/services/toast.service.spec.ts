import { ToastService } from './toast.service';

describe('ToastService', () => {
  let servicio: ToastService;

  beforeEach(() => {
    servicio = new ToastService();
  });

  it('encola una notificación con su tipo y mensaje', () => {
    servicio.success('Registro guardado');

    expect(servicio.toasts().length).toBe(1);
    expect(servicio.toasts()[0].tipo).toBe('success');
    expect(servicio.toasts()[0].mensaje).toBe('Registro guardado');
  });

  it('acumula varias notificaciones y las cierra por id', () => {
    servicio.info('uno');
    servicio.error('dos');

    expect(servicio.toasts().length).toBe(2);

    servicio.cerrar(servicio.toasts()[0].id);

    expect(servicio.toasts().length).toBe(1);
    expect(servicio.toasts()[0].mensaje).toBe('dos');
  });
});
