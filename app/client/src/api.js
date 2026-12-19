const API_BASE = '/api';
export const TOKEN_STORAGE_KEY = 'qlda_token';

function authHeaders() {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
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

export function runAiPipeline(code) {
  return request(`/projects/${encodeURIComponent(code)}/ai/pipeline`, {
    method: 'POST',
  });
}

export function resetDemo() {
  return request('/reset', {
    method: 'POST',
  });
}

export function chatWithAi({ agentId, message, projectCode, fileText, fileName, autoApply, history }) {
  return request('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ agentId, message, projectCode, fileText, fileName, autoApply, history }),
  });
}

export function applyAiActions(code, payload) {
  return request(`/projects/${encodeURIComponent(code)}/ai/apply-actions`, {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export function generateProjectPresentation(code, payload) {
  return request(`/projects/${encodeURIComponent(code)}/ai/present`, {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export function createWarRoomThread(payload) {
  return request('/warroom', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function replyWarRoomThread(id, payload) {
  return request(`/warroom/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function resolveWarRoomThread(id, payload) {
  return request(`/warroom/${encodeURIComponent(id)}/resolve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateWebhookConfig(payload) {
  return request('/settings/webhook', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function testWebhook(url) {
  return request('/settings/webhook/test', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
}

export function updateAiConfig(payload) {
  return request('/settings/ai-config', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function testAiConfig(payload) {
  return request('/settings/ai-config/test', {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export function createAiRole(payload) {
  return request('/settings/ai-roles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAiRole(id, payload) {
  return request(`/settings/ai-roles/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteAiRole(id) {
  return request(`/settings/ai-roles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function analyzeAiRoleFile(id, payload) {
  return request(`/settings/ai-roles/${encodeURIComponent(id)}/analyze-file`, {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export function createAiProvider(payload) {
  return request('/settings/ai-providers', {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export function updateAiProvider(id, payload) {
  return request(`/settings/ai-providers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload || {}),
  });
}

export function deleteAiProvider(id) {
  return request(`/settings/ai-providers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function testAiProvider(id, payload) {
  return request(`/settings/ai-providers/${encodeURIComponent(id)}/test`, {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export function syncAiProviders() {
  return request('/settings/ai-providers/sync', {
    method: 'POST',
  });
}

export function updateAiLimits(payload) {
  return request('/settings/ai-limits', {
    method: 'PATCH',
    body: JSON.stringify(payload || {}),
  });
}
