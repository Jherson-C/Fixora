/**
 * Configuración de producción.
 *
 * `apiBaseUrl` es relativa porque se asume que el frontend y la API se publican
 * bajo el mismo origen (por ejemplo, con un proxy inverso que redirige `/api`
 * hacia Spring Boot). Si el backend se despliega en otro dominio, cambia este
 * valor por la URL absoluta correspondiente.
 */
export const environment = {
  production: true,
  apiBaseUrl: '/api',
};
