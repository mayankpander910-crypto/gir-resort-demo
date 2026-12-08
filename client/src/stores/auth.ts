import { defineStore } from 'pinia';
import api, { setAccessToken } from '@/services/api';
import type { User } from '@/types';

interface AuthState { user: User | null; token: string | null; initialized: boolean }

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({ user: null, token: localStorage.getItem('accessToken'), initialized: false }),
  getters: {
    isAuthenticated: (s) => !!s.token && !!s.user,
    isAdmin: (s) => !!s.user?.roles?.some((r) => ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(r)),
  },
  actions: {
    clear() { this.user = null; this.token = null; setAccessToken(null); },
    async login(email: string, password: string) {
      const { data } = await api.post('/auth/login', { email, password });
      this.user = data.data.user;
      this.token = data.data.accessToken;
      setAccessToken(this.token);
      return this.user;
    },
    async register(payload: { name: string; email: string; phone?: string; password: string }) {
      const { data } = await api.post('/auth/register', payload);
      this.user = data.data.user;
      this.token = data.data.accessToken;
      setAccessToken(this.token);
      return this.user;
    },
    async fetchMe() {
      if (!this.token) { this.initialized = true; return; }
      try {
        const { data } = await api.get('/auth/me');
        this.user = data.data.user;
      } catch { this.clear(); }
      this.initialized = true;
    },
    async logout() {
      try { await api.post('/auth/logout'); } catch { /* ignore */ }
      this.clear();
    },
  },
});
