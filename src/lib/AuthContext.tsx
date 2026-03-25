import React, { createContext, useState, useContext, useEffect, useRef, ReactNode } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';
import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { supabase } from '../api/base44Client';
import { GOOGLE_WEB_CLIENT_ID, GOOGLE_IOS_CLIENT_ID } from '../config';

// Dismisses the web browser popup if left open
WebBrowser.maybeCompleteAuthSession();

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
  signInWithGoogle: () => Promise<void>;
  sendMagicLink: (email: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<{ type: string; message: string } | null>(null);
  const profileLoadingRef = useRef(false);

  // Configure native Google Sign-In only when not running in Expo Go
  useEffect(() => {
    if (Constants.appOwnership !== 'expo' && GOOGLE_WEB_CLIENT_ID) {
      GoogleSignin.configure({
        webClientId: GOOGLE_WEB_CLIENT_ID,
        iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
        offlineAccess: false,
      });
    }
  }, []);

  useEffect(() => {
    initAuth();

    // Listen for auth state changes (sign in / sign out / token refresh)
    // This is the SINGLE source of truth for auth state transitions
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          await loadProfile(session.user);
          setIsLoadingAuth(false);
        } else {
          setUser(null);
          setIsAuthenticated(false);
          setIsLoadingAuth(false);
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
    // Guard against duplicate concurrent calls (e.g. signInWithIdToken + onAuthStateChange)
    if (profileLoadingRef.current) return;
    profileLoadingRef.current = true;

    try {
      // Fetch profile from users table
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
    } finally {
      profileLoadingRef.current = false;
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
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // Directly load profile instead of redundant checkAuth() which can hang
    if (data.user) await loadProfile(data.user);
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName || '' } },
    });
    if (error) throw error;
    // If sign-up auto-confirms (no email verification), load profile directly
    if (data.user && data.session) await loadProfile(data.user);
  };

  /** Extract auth tokens/code from a callback URL and set the session */
  const handleAuthUrl = async (url: string): Promise<boolean> => {
    try {
      // PKCE flow — code in query params
      const urlObj = new URL(url);
      const code = urlObj.searchParams.get('code');
      if (code) {
        const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeErr) throw exchangeErr;
        return true;
      }
      // Implicit flow fallback — tokens in hash fragment
      const hashParams = new URLSearchParams(url.split('#')[1] || '');
      const access_token = hashParams.get('access_token');
      const refresh_token = hashParams.get('refresh_token');
      if (access_token && refresh_token) {
        const { error: sessionErr } = await supabase.auth.setSession({ access_token, refresh_token });
        if (sessionErr) throw sessionErr;
        return true;
      }
    } catch (e) {
      console.error('handleAuthUrl error:', e);
    }
    return false;
  };

  // Listen for deep-link auth callbacks (handles redirect from browser)
  useEffect(() => {
    const handleUrl = ({ url }: { url: string }) => {
      if (url && url.includes('auth/callback')) {
        handleAuthUrl(url);
      }
    };

    // Check if the app was opened via a deep link
    Linking.getInitialURL().then((url) => {
      if (url && url.includes('auth/callback')) {
        handleAuthUrl(url);
      }
    });

    // Listen for incoming deep links while app is running
    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, []);

  /** Google Sign-In — native sheet if configured, browser fallback */
  const signInWithGoogle = async () => {
    setIsLoadingAuth(true);

    // Try native Google Sign-In first when module is available (not Expo Go)
    if (Constants.appOwnership !== 'expo' && GOOGLE_WEB_CLIENT_ID) {
      try {
        await GoogleSignin.hasPlayServices();
        const response = await GoogleSignin.signIn();
        const idToken = response.data?.idToken;
        if (!idToken) throw new Error('No ID token from Google');

        const { error } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: idToken,
        });
        if (error) throw error;
        // onAuthStateChange listener will call loadProfile & set isAuthenticated
        return;
      } catch (err: any) {
        if (isErrorWithCode(err) && err.code === statusCodes.SIGN_IN_CANCELLED) {
          setIsLoadingAuth(false);
          throw new Error('Sign in was cancelled');
        }
        // Fall through to browser-based approach on other errors
        console.warn('Native Google Sign-In failed or unsupported, trying browser:', err?.message || err);
      }
    }

    // Browser-based fallback
    const redirectUri = Linking.createURL('auth/callback');
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUri,
        skipBrowserRedirect: true,
      },
    });
    if (error) {
      setIsLoadingAuth(false);
      throw error;
    }
    if (!data?.url) {
      setIsLoadingAuth(false);
      throw new Error('No OAuth URL returned');
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);

    if (result.type === 'success' && result.url) {
      await handleAuthUrl(result.url);
    } else if (result.type === 'cancel') {
      setIsLoadingAuth(false);
      throw new Error('Sign in was cancelled');
    }
  };

  /** Send magic link (passwordless) sign-in email */
  const sendMagicLink = async (email: string) => {
    const redirectUri = Linking.createURL('auth/callback');
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectUri },
    });
    if (error) throw error;
  };

  /** Send password reset email */
  const resetPassword = async (email: string) => {
    const redirectUri = Linking.createURL('auth/callback');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUri,
    });
    if (error) throw error;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, isLoadingAuth, authError, logout, login, signUp, signInWithGoogle, sendMagicLink, resetPassword, checkAuth }}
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
