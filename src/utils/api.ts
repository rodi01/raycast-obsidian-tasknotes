const BASE_PATH = "/api";

export function getApiUrl(port: string, path: string): string {
  // Remove leading slash if present to avoid double slashes
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `http://localhost:${port}${BASE_PATH}/${cleanPath}`;
}

export const API_ENDPOINTS = {
  tasks: "tasks",
  updateTask: (taskId: string) => `tasks/${encodeURIComponent(taskId)}`,
  toggleStatus: (taskId: string) => `tasks/${encodeURIComponent(taskId)}/toggle-status`,
  deleteTask: (taskId: string) => `tasks/${encodeURIComponent(taskId)}`,
  nlpCreate: "nlp/create",
  nlpParse: "nlp/parse",
} as const;

export function getFetchOptions(method: string = "GET", body?: any, authToken?: string) {
  const headers: Record<string, string> = {};
  if (method !== "GET" && method !== "HEAD") {
    headers["Content-Type"] = "application/json";
  }
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const opts: any = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  return opts as RequestInit;
}
