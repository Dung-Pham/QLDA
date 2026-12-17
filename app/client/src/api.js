const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errData = await res.json();
      if (errData?.error || errData?.message) {
        message = errData.error || errData.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return res.json();
}

export function login(email, password) {
  return request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function fetchState() {
  return request('/state');
}

export function createIntake(payload) {
  return request('/intake', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function decideIntake(id, payload) {
  return request(`/intake/${encodeURIComponent(id)}/decide`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function patchProject(code, patch, logMessage) {
  return request(`/projects/${encodeURIComponent(code)}`, {
    method: 'PATCH',
    body: JSON.stringify({ patch, logMessage }),
  });
}

export function runAiAgent(code, agent) {
  return request(`/projects/${encodeURIComponent(code)}/ai/${encodeURIComponent(agent)}`, {
    method: 'POST',
  });
}

export function resetDemo() {
  return request('/reset', {
    method: 'POST',
  });
}
