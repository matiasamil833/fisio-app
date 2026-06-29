import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null, // { id, nombre, apellidos, email, rol }

      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setUser: (user) => set({ user }),

      isAuthenticated: () => !!get().accessToken,
      hasRole: (...roles) => roles.includes(get().user?.rol),

      logout: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: "fisio-auth-storage" }
  )
);
