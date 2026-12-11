// Wspólne funkcje dla wszystkich ekranów.
'use strict';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Coś poszło nie tak');
    err.status = res.status;
    throw err;
  }
  return data;
}

const $ = (sel, root = document) => root.querySelector(sel);

// Bezpieczne tworzenie elementów (bez innerHTML z danymi użytkownika).
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

function toast(msg, isError = false, durationMs = 3500) {
  const t = h('div', { class: `toast${isError ? ' error' : ''}` }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), durationMs);
}

function stampGrid(stamps, required) {
  const grid = h('div', { class: 'stamps', style: `--cols:${required > 10 ? 6 : 5}` });
  for (let i = 0; i < required; i++) {
    grid.append(h('div', { class: `stamp${i < stamps ? ' on' : ''}${i === required - 1 ? ' last' : ''}` }, i === required - 1 ? '★' : ''));
  }
  return grid;
}

function formatDate(s) {
  if (!s) return '–';
  return new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('pl-PL');
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
