const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, ...options } = {}
) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: 'include', // Sends/receives Spring Security JSESSIONID cookie
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...options,
    });
  } catch (err) {
    if (err instanceof TypeError) {
      const networkErr = new Error(
        `Cannot reach QuickCourt backend at ${BASE_URL}. Make sure the Spring Boot server is running on port 8080.`
      );
      networkErr.status = 0;
      networkErr.isNetworkError = true;
      throw networkErr;
    }
    throw err;
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const httpErr = new Error(data?.message || `Request failed (${response.status})`);
    httpErr.status = response.status;
    httpErr.data = data;
    throw httpErr;
  }
  return data;
}
