import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { supabase } from '../api/base44Client';

/** Hardcoded super-admin emails that should always have admin role */
const SUPER_ADMINS = ['chapsworth@gmail.com'];

interface AuthContextType {
  user: any | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  authError: { type: string; message: string } | null;
  logout: () => void;
  login: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName?: string) => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<{ type: string; message: string } | null>(null);

  useEffect(() => {
    initAuth();

    // Listen for auth state changes (sign in / sign out / token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          await loadProfile(session.user);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      },
    );

    return () => subscription.unsubscribe();
  }, []);

  const initAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        await loadProfile(session.user);
      }
    } catch {
      // no stored session
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const loadProfile = async (authUser: any) => {
    try {
      // Fetch profile from users table (matches web app)
      const { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

      const merged = {
        id: authUser.id,
        email: authUser.email,
        full_name: authUser.user_metadata?.full_name || authUser.email,
        role: 'member',
        ...(profile ?? {}),
      };

      // Ensure super-admin promotion
      if (
        merged.email &&
        SUPER_ADMINS.includes(merged.email.toLowerCase()) &&
        merged.role !== 'admin'
      ) {
        try {
          await supabase.from('users').update({ role: 'admin' }).eq('id', merged.id);
          merged.role = 'admin';
        } catch (e) {
          console.warn('Failed to set super-admin role:', e);
        }
      }

      setUser(merged);
      setIsAuthenticated(true);
      setAuthError(null);
    } catch {
      // Still set basic auth info even if profile fetch fails
      setUser({ id: authUser.id, email: authUser.email, role: 'member' });
      setIsAuthenticated(true);
    }
  };

  const checkAuth = async () => {
    try {
      setIsLoadingAuth(true);
      const { data: { user: authUser }, error } = await supabase.auth.getUser();
      if (error || !authUser) {
        setUser(null);
        setIsAuthenticated(false);
        setAuthError({ type: 'auth_required', message: 'Authentication required' });
        return;
      }
      await loadProfile(authUser);
    } catch {
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await checkAuth();
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName || '' } },
    });
    if (error) throw error;
    await checkAuth();
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, isLoadingAuth, authError, logout, login, signUp, checkAuth }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
