const BASE = '/api';

export async function sendMessage(sessionId, content, files = []) {
  if (files && files.length > 0) {
    const form = new FormData();
    form.append('sessionId', sessionId);
    form.append('content', content || '');
    for (let i = 0; i < files.length; i++) {
      form.append('files', files[i]);
    }
    const res = await fetch(`${BASE}/chat/message`, {
      method: 'POST',
      body: form
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || res.statusText);
    }
    return res.json();
  }
  const res = await fetch(`${BASE}/chat/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, content })
  });
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

export async function getConversations(params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}/conversations?${q}`);
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

export async function getConversation(id) {
  const res = await fetch(`${BASE}/conversations/${id}`);
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

export async function deleteConversation(id) {
  const res = await fetch(`${BASE}/conversations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

export async function getConversationMessages(id) {
  const res = await fetch(`${BASE}/conversations/${id}/messages`);
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

export async function getAnalyticsOverview(params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}/analytics/overview?${q}`);
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

export async function getAnalyticsEvents(params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}/analytics/events?${q}`);
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}
