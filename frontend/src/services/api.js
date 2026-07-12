const BASE_URL = 'http://localhost:8080';

class ApiError extends Error {
  constructor(status, errors) {
    super(errors?.[0]?.description || `API Error: ${status}`);
    this.status = status;
    this.errors = errors || [];
  }
}

async function request(method, path, body = null, params = {}) {
  // Build query string
  const url = new URL(`${BASE_URL}${path}`);
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      url.searchParams.append(key, String(val));
    }
  });

  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url.toString(), options);

  // Read response body as JSON
  let payload;
  try {
    payload = await response.json();
  } catch (e) {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(response.status, payload?.errors);
  }

  return payload; // Returns the full envelope { data, errors, paging, expandable }
}

export const api = {
  get: (path, params) => request('GET', path, null, params),
  post: (path, body, params) => request('POST', path, body, params),
  put: (path, body, params) => request('PUT', path, body, params),
  delete: (path, params) => request('DELETE', path, null, params),
};
