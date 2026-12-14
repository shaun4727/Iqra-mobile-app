import { create } from 'zustand';
import type { AuthUser, TeacherPermissions } from '../types/api.types';
import { clearTokens, getAccessToken, setTokens } from '../lib/token-storage';
import { apiClient } from '../api/client';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  hasTeacherPermission: (perm: keyof TeacherPermissions) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isHydrating: true,

  login: async (identifier, password) => {
    const res = await apiClient.post('/auth/login', { identifier, password });
    const payload = res.data?.data ?? res.data;
    const accessToken: string = payload.accessToken;
    const refreshToken: string | undefined = payload.refreshToken;
    const loggedInUser: AuthUser = payload.user;

    await setTokens(accessToken, refreshToken);

    let finalUser = loggedInUser;
    try {
      const meRes = await apiClient.get('/auth/me');
      finalUser = meRes.data?.data?.user ?? meRes.data?.data ?? loggedInUser;
    } catch {
      // /auth/me না থাকলে login রেসপন্সের user ব্যবহার করা হবে
    }

    set({
      user: finalUser,
      isAuthenticated: true,
    });
  },

  refreshProfile: async () => {
    const res = await apiClient.get('/auth/me');
    const profile = res.data?.data?.user ?? res.data?.data;
    if (profile) {
      set({ user: profile, isAuthenticated: true });
    }
  },

  logout: async () => {
    await clearTokens();
    set({ user: null, isAuthenticated: false });
  },

  hydrate: async () => {
    set({ isHydrating: true });
    try {
      const token = await getAccessToken();
      if (!token) {
        set({ user: null, isAuthenticated: false, isHydrating: false });
        return;
      }
      const res = await apiClient.get('/auth/me');
      const profile = res.data?.data?.user ?? res.data?.data ?? null;
      set({
        user: profile,
        isAuthenticated: Boolean(profile),
        isHydrating: false,
      });
    } catch {
      await clearTokens();
      set({ user: null, isAuthenticated: false, isHydrating: false });
    }
  },

  hasTeacherPermission: (perm) => {
    const user = get().user;
    if (!user) return false;
    if (user.role === 'ADMIN') return true;
    if (user.role === 'TEACHER') {
      return Boolean(user.permissions?.[perm]);
    }
    return false;
  },
}));