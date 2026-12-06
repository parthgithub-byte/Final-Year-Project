// One small fetch wrapper for the whole app. It adds the token, unwraps the
// { data } / { error } envelope and turns API errors into thrown ApiErrors.
const TOKEN_KEY = "fraud.token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(status, error = {}) {
    super(error.message || `Request failed (${status})`);
    this.status = status;
    this.code = error.code;
    this.details = error.details;
  }
}

async function request(method, path, body) {
  const token = tokenStore.get();
  const isForm = body instanceof FormData;
  const res = await fetch(`/api/v1${path}`, {
    method,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(body && !isForm && { "content-type": "application/json" }),
    },
    body: body && (isForm ? body : JSON.stringify(body)),
  });
  if (res.status === 204) return null;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    // an expired session anywhere sends the user back to the login page
    if (res.status === 401 && token) window.dispatchEvent(new Event("auth:expired"));
    throw new ApiError(res.status, json.error);
  }
  return json;
}

// Lists return the whole envelope ({ data, page, limit, total }); single items return data.
export const api = {
  list: (path) => request("GET", path),
  get: async (path) => (await request("GET", path)).data,
  post: async (path, body) => (await request("POST", path, body))?.data,
  patch: async (path, body) => (await request("PATCH", path, body))?.data,
  put: async (path, body) => (await request("PUT", path, body))?.data,
  del: (path) => request("DELETE", path),
};

// ?a=1&b=2 from an object, skipping empty values
export function qs(params) {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)).toString();
  return s ? `?${s}` : "";
}
