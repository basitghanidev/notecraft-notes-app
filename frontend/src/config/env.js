/**
 * Reads Vite environment configuration safely in both browser and Jest test environments.
 */
export function getEnvConfig() {
  return {
    apiUrl:
      (typeof window !== 'undefined' && window.__APP_API_URL__) ||
      'http://localhost:5000/api',
    socketUrl:
      (typeof window !== 'undefined' && window.__APP_SOCKET_URL__) ||
      'http://localhost:5000',
  };
}
