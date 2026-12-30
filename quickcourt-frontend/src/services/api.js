// In production (Vercel), always proxy through same-origin /api so mobile browsers
// (iPhone Safari, Chrome, Brave, Incognito) reliably keep HttpOnly session cookies.
const BASE_URL = import.meta.env.PROD
  ? '/api'
  : import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, ...options } = {}
) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: 'include', // Sends/receives HttpOnly QC_SESSION cookie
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
        import.meta.env.PROD
          ? 'Cannot reach QuickCourt server right now. Please wait a moment and try again.'
          : `Cannot reach QuickCourt backend at ${BASE_URL}. Make sure the Spring Boot server is running on port 8080.`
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
