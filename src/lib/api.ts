import type {
  AgentProposalResponse,
  ApprovalStatus,
  CatalogueItem,
  OptimizerResponse,
  RoomConstraints,
  RoomDimensions,
  RoomProject,
  RoomType,
  StylePreference,
  UserAccount,
  UserRole,
} from '../types/design.ts';

const TOKEN_STORAGE_KEY = 'space_genius_token';

export function getStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (!token) {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota errors
  }
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  health: () => apiFetch<{ ok: boolean; aiConfigured: boolean }>('/api/health'),

  login: (email: string, password: string) =>
    apiFetch<{ user: UserAccount; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    apiFetch<{ user: UserAccount; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  me: () => apiFetch<{ user: UserAccount }>('/api/auth/me'),

  listProjects: () => apiFetch<{ projects: RoomProject[] }>('/api/projects'),

  getProject: (id: string) => apiFetch<{ project: RoomProject }>(`/api/projects/${encodeURIComponent(id)}`),

  getSharedProject: (token: string) =>
    apiFetch<{ project: RoomProject }>(`/api/share/${encodeURIComponent(token)}`),

  createProject: (payload: Partial<RoomProject>) =>
    apiFetch<{ project: RoomProject }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProject: (id: string, patch: Partial<RoomProject>) =>
    apiFetch<{ project: RoomProject }>(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  deleteProject: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  submitApproval: (id: string, status: ApprovalStatus, message: string) =>
    apiFetch<{ project: RoomProject }>(`/api/projects/${encodeURIComponent(id)}/approval`, {
      method: 'POST',
      body: JSON.stringify({ status, message }),
    }),

  listCatalogue: () => apiFetch<{ items: CatalogueItem[] }>('/api/catalogue'),

  createCatalogueItem: (item: Omit<CatalogueItem, 'id'>) =>
    apiFetch<{ item: CatalogueItem }>('/api/catalogue', {
      method: 'POST',
      body: JSON.stringify(item),
    }),

  updateCatalogueItem: (id: string, item: Partial<CatalogueItem>) =>
    apiFetch<{ item: CatalogueItem }>(`/api/catalogue/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    }),

  deleteCatalogueItem: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/catalogue/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  listUsers: () => apiFetch<{ users: UserAccount[] }>('/api/users'),

  updateUserRole: (id: string, role: UserRole) =>
    apiFetch<{ user: UserAccount }>(`/api/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  optimizeSpace: (payload: {
    dimensions: RoomDimensions;
    roomType: RoomType;
    stylePreference: StylePreference;
    budgetUsd: number;
    constraints: RoomConstraints;
  }) =>
    apiFetch<OptimizerResponse>('/api/ai/optimize-space', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  designAgent: (payload: {
    instruction: string;
    project: Pick<
      RoomProject,
      'name' | 'roomType' | 'stylePreference' | 'budgetUsd' | 'dimensions' | 'constraints' | 'finishes' | 'items'
    >;
  }) =>
    apiFetch<AgentProposalResponse>('/api/ai/design-agent', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
