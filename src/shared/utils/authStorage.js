const TOKEN_KEY = "ic_token";
const USER_KEY = "ic_user";

/**
 * Tab-isolated auth storage:
 * - Reads from sessionStorage first so each browser tab keeps its own logged-in role/session.
 * - Seeds sessionStorage once from localStorage when a brand-new tab is opened.
 * - Writes to both sessionStorage (tab-local) and localStorage (new-tab default).
 */
export function getAuthToken() {
  let token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) {
    token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
      const user = localStorage.getItem(USER_KEY);
      if (user) sessionStorage.setItem(USER_KEY, user);
    }
  }
  return token;
}

export function getAuthUser() {
  getAuthToken();
  const raw = sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  const serialized = JSON.stringify(user);
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, serialized);
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, serialized);
}

export function setAuthUser(user) {
  const serialized = JSON.stringify(user);
  sessionStorage.setItem(USER_KEY, serialized);
  const tabToken = sessionStorage.getItem(TOKEN_KEY);
  if (tabToken && localStorage.getItem(TOKEN_KEY) === tabToken) {
    localStorage.setItem(USER_KEY, serialized);
  }
}

export function clearAuthSession() {
  const tabToken = sessionStorage.getItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  if (!tabToken || localStorage.getItem(TOKEN_KEY) === tabToken) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
