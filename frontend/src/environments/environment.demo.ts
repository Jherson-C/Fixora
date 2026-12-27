import { demoInterceptor } from '../app/demo/demo.interceptor';

/** Demo sin servidor: la API se simula en el navegador (ver src/app/demo). */
export const environment = {
  production: true,
  demo: true,
  apiBaseUrl: '/api',
  interceptores: [demoInterceptor],
};
