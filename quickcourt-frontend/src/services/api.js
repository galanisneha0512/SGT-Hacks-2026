const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, ...options } = {}
) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: 'include', // Sends/receives Spring Security JSESSIONID cookie
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...options,
  });

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return data;
}
