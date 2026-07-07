export type Project = {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
};

export type DocumentFormat = "markdown" | "richtext" | "latex" | "html";

export type VaultDocument = {
  id: string;
  project_id: string;
  parent_id: string | null;
  title: string;
  slug: string;
  format: DocumentFormat;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  backlinks?: Array<Record<string, string>>;
  outbound_links?: Array<Record<string, string>>;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000/api/v1";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("manuvault_token");
}

export function setToken(token: string): void {
  window.localStorage.setItem("manuvault_token", token);
}

export function clearToken(): void {
  window.localStorage.removeItem("manuvault_token");
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || response.statusText);
  }
  return response.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<void> {
  const result = await api<{ access_token: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
  setToken(result.access_token);
}

export async function register(email: string, displayName: string, password: string): Promise<void> {
  const result = await api<{ access_token: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, display_name: displayName, password })
  });
  setToken(result.access_token);
}

export const artifactUrl = (downloadUrl: string) => `${API_BASE.replace(/\/api\/v1$/, "")}${downloadUrl}`;
