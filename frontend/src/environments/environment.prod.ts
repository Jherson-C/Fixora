/**
 * Configuración de producción.
 *
 * El frontend se publica en Netlify y la API en Render (dominios distintos),
 * por eso `apiBaseUrl` es absoluta. El origen de Netlify debe estar permitido
 * en el backend con APP_CORS_ALLOWED_ORIGINS.
 */
export const environment = {
  production: true,
  apiBaseUrl: 'https://fixora-api-y5ln.onrender.com/api',
};
