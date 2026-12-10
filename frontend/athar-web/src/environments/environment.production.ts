export const environment = {
  production: true,
  // The published site serves the front end and the API from the same origin
  // (the Angular build is copied into backend/Athar.Api/wwwroot), so every
  // request stays relative: no API host, no CORS.
  apiBaseUrl: '/api',
  apiOrigin: ''
};
