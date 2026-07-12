const BASE_URL = (process.env.REACT_APP_API_BASE_URL || 'http://localhost:8089').replace(/\/$/, '');

const TOKEN_KEY = 'transitops_token';
const USER_KEY = 'transitops_user';
const ORG_KEY = 'transitops_org_id';

export class ApiError extends Error {
  constructor(status, errors) {
    super(errors?.[0]?.description || `API Error: ${status}`);
    this.status = status;
    this.errors = errors || [];
  }
}

function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function withAuthParams(params = {}) {
  const next = { ...params };
  try {
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedUser) {
      const user = JSON.parse(savedUser);
      if (user?.id && next.user_id == null) {
        next.user_id = user.id;
      }
    }
  } catch (_) {
    /* ignore */
  }
  const orgId = localStorage.getItem(ORG_KEY);
  if (orgId) {
    if (next.organizationId == null) next.organizationId = orgId;
    if (next.org_id == null) next.org_id = orgId;
  }
  return next;
}

async function request(method, path, body = null, params = {}) {
  const url = new URL(`${BASE_URL}${path}`);
  const query = withAuthParams(params);
  Object.entries(query).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      url.searchParams.append(key, String(val));
    }
  });

  const options = {
    method,
    headers: authHeaders(),
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url.toString(), options);

  let payload;
  try {
    payload = await response.json();
  } catch (e) {
    payload = null;
  }

  if (!response.ok) {
    // Prefer backend envelope errors, fall back to JWT filter { error: "..." }
    const errors = payload?.errors || (payload?.error ? [{ description: payload.error }] : null);
    throw new ApiError(response.status, errors);
  }

  return payload;
}

export const api = {
  get: (path, params) => request('GET', path, null, params),
  post: (path, body, params) => request('POST', path, body, params),
  put: (path, body, params) => request('PUT', path, body, params),
  delete: (path, params) => request('DELETE', path, null, params),
};
