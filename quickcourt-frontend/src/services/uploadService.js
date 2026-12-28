const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";
export async function uploadFile(file) {
  const form = new FormData();
  form.append("file", file);
  const token = localStorage.getItem("qc_token");
  const response = await fetch(`${BASE_URL}/uploads`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || "Upload failed");
  return data;
}
