export const environment = {
  production: true,
  // El frontend se sirve desde el MISMO origen que la API y Keycloak (gateway
  // nginx): rutas relativas, sin CORS y sin configurar URLs absolutas.
  apiUrl: '/api',
  keycloak: {
    url: '/auth',
    realm: 'piedrazul',
    clientId: 'piedrazul-frontend',
  },
};