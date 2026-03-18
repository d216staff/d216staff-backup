import { useEffect, useRef, useCallback } from 'react';
import { Platform, AppState } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44, supabase } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';

// ── Notification queries ─────────────────────────────────────
export function useNotifications(limit = 50) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading, refetch } = useQuery({
    queryKey: ['notifications', user?.email],
    queryFn: () => base44.entities.Notification.filter({ user_email: user.email }),
    enabled: !!user?.email,
    refetchInterval: 30000,
  });

  // Sort client-side (desc by created_date)
  const sorted = [...notifications].sort((a: any, b: any) =>
    new Date(b.created_date).getTime() - new Date(a.created_date).getTime()
  ).slice(0, limit);

  const unreadCount = sorted.filter((n: any) => !n.is_read).length;
  const unread = sorted.filter((n: any) => !n.is_read);
  const read = sorted.filter((n: any) => n.is_read);

  // Realtime subscription
  useEffect(() => {
    if (!user?.email) return;

    const channel = supabase
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_email=eq.${user.email}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user?.email, queryClient]);

  // Refetch on app foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refetch();
    });
    return () => sub.remove();
  }, [refetch]);

  const markAsRead = useMutation({
    mutationFn: (id: string) => base44.entities.Notification.update(id, { is_read: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      const ids = unread.map((n: any) => n.id);
      await Promise.all(ids.map((id: string) => base44.entities.Notification.update(id, { is_read: true })));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const deleteNotification = useMutation({
    mutationFn: (id: string) => base44.entities.Notification.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const clearAll = useMutation({
    mutationFn: async () => {
      await Promise.all(sorted.map((n: any) => base44.entities.Notification.delete(n.id)));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return {
    notifications: sorted,
    unread,
    read,
    unreadCount,
    isLoading,
    refetch,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  };
}

// ── Notification preferences ─────────────────────────────────
export function useNotificationPreferences() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: prefs, isLoading } = useQuery({
    queryKey: ['notification-prefs', user?.email],
    queryFn: async () => {
      const results = await base44.entities.NotificationPreference.filter({ user_email: user.email });
      return results[0] || null;
    },
    enabled: !!user?.email,
  });

  const updatePrefs = useMutation({
    mutationFn: async (updates: Record<string, any>) => {
      if (prefs?.id) {
        return base44.entities.NotificationPreference.update(prefs.id, updates);
      } else {
        return base44.entities.NotificationPreference.create({
          user_email: user.email,
          ...updates,
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notification-prefs'] }),
  });

  return { prefs, isLoading, updatePrefs };
}

// ── Push token registration ──────────────────────────────────
export function usePushTokenRegistration() {
  const { user } = useAuth();
  const registered = useRef(false);

  const registerToken = useCallback(async (token: string) => {
    if (!user?.email || registered.current) return;

    try {
      // Check if token already exists
      const existing = await base44.entities.PushToken.filter({ token });
      if (existing.length > 0) {
        // Update to current user if needed
        if (existing[0].user_email !== user.email) {
          await base44.entities.PushToken.update(existing[0].id, {
            user_email: user.email,
            active: true,
          });
        }
      } else {
        await base44.entities.PushToken.create({
          user_email: user.email,
          token,
          platform: Platform.OS as 'ios' | 'android',
          active: true,
        });
      }
      registered.current = true;
    } catch (e) {
      console.warn('Failed to register push token:', e);
    }
  }, [user?.email]);

  return { registerToken };
}
