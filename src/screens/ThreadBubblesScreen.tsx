import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, Animated, PanResponder,
  Dimensions, Modal, ScrollView, TextInput, StyleSheet,

} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS, GLASS } from '../lib/theme';

const { width: SW, height: SH } = Dimensions.get('window');

// ── Circle size presets ──────────────────────────────────────
const CIRCLE_SIZES: Record<string, number> = { sm: 64, md: 88, lg: 120 };

const THREAD_COLORS = [
  '#727CFF', '#3b82f6', '#a855f7', '#22c55e',
  '#f97316', '#06b6d4', '#ec4899', '#eab308',
  '#ef4444', '#8B5CF6',
];

function getInitials(name: string) {
  return (name || '?')
    .split(' ')
    .map((w) => w?.[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// ══════════════════════════════════════════════════════════════
//  PHYSICS SIMULATION
// ══════════════════════════════════════════════════════════════
interface BubbleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number; // radius
  weight: number; // mass / center-pull factor
  id: string;
}

function initBubbles(
  threads: any[],
  cx: number,
  cy: number,
): BubbleState[] {
  return threads.map((t, i) => {
    const r = (CIRCLE_SIZES[t.size] || CIRCLE_SIZES.md) / 2;
    const angle = (i / Math.max(threads.length, 1)) * Math.PI * 2;
    const spread = Math.min(SW, SH) * 0.25;
    return {
      id: t.id,
      x: cx + Math.cos(angle) * spread * (0.5 + Math.random() * 0.5),
      y: cy + Math.sin(angle) * spread * (0.5 + Math.random() * 0.5),
      vx: 0,
      vy: 0,
      r,
      weight: r / 60, // bigger = heavier center pull
    };
  });
}

function stepPhysics(
  bubbles: BubbleState[],
  cx: number,
  cy: number,
  dragIdx: number | null,
  dragPos: { x: number; y: number } | null,
  padding: { top: number; bottom: number },
) {
  const dt = 1;
  const centerPull = 0.0008;
  const repulsion = 1.2;
  const damping = 0.92;
  const topBound = padding.top + 10;
  const bottomBound = SH - padding.bottom - 10;

  for (let i = 0; i < bubbles.length; i++) {
    const b = bubbles[i];

    // If being dragged, snap to drag position
    if (dragIdx === i && dragPos) {
      b.x = dragPos.x;
      b.y = dragPos.y;
      b.vx = 0;
      b.vy = 0;
      continue;
    }

    // Center attraction (stronger for bigger bubbles)
    const dx = cx - b.x;
    const dy = cy - b.y;
    const distCenter = Math.sqrt(dx * dx + dy * dy) || 1;
    b.vx += (dx / distCenter) * centerPull * b.weight * distCenter * 0.08;
    b.vy += (dy / distCenter) * centerPull * b.weight * distCenter * 0.08;

    // Repulsion from other bubbles
    for (let j = 0; j < bubbles.length; j++) {
      if (i === j) continue;
      const o = bubbles[j];
      const rx = b.x - o.x;
      const ry = b.y - o.y;
      const dist = Math.sqrt(rx * rx + ry * ry) || 1;
      const minDist = b.r + o.r + 6; // 6px gap
      if (dist < minDist) {
        const force = ((minDist - dist) / minDist) * repulsion;
        const nx = rx / dist;
        const ny = ry / dist;
        b.vx += nx * force;
        b.vy += ny * force;
      }
    }

    // Damping
    b.vx *= damping;
    b.vy *= damping;

    // Integrate
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Boundary constraints
    if (b.x - b.r < 8) { b.x = b.r + 8; b.vx *= -0.5; }
    if (b.x + b.r > SW - 8) { b.x = SW - b.r - 8; b.vx *= -0.5; }
    if (b.y - b.r < topBound) { b.y = topBound + b.r; b.vy *= -0.5; }
    if (b.y + b.r > bottomBound) { b.y = bottomBound - b.r; b.vy *= -0.5; }
  }
}

// ══════════════════════════════════════════════════════════════
//  SINGLE ANIMATED BUBBLE
// ══════════════════════════════════════════════════════════════
function BubbleView({
  thread,
  posX,
  posY,
  radius,
  onTap,
  onLongPress,
  onDragStart,
  onDragMove,
  onDragEnd,
  isEditing,
}: {
  thread: any;
  posX: Animated.Value;
  posY: Animated.Value;
  radius: number;
  onTap: () => void;
  onLongPress: () => void;
  onDragStart: () => void;
  onDragMove: (x: number, y: number) => void;
  onDragEnd: () => void;
  isEditing: boolean;
}) {
  const size = radius * 2;
  const color = thread.color || COLORS.secondary;
  const isChannel = thread.type === 'channel';
  const isDM = thread.type === 'dm';
  const fontSize = size < 70 ? 9 : size < 100 ? 11 : 13;
  const iconSize = size < 70 ? 20 : size < 100 ? 26 : 32;
  const scale = useRef(new Animated.Value(1)).current;
  const longPressTimer = useRef<any>(null);
  const isDragging = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 4 || Math.abs(gs.dy) > 4,
      onPanResponderGrant: (evt) => {
        Animated.spring(scale, {
          toValue: 1.08,
          useNativeDriver: true,
          friction: 6,
        }).start();
        isDragging.current = false;
        longPressTimer.current = setTimeout(() => {
          if (!isDragging.current) {
            Animated.sequence([
              Animated.spring(scale, { toValue: 1.15, useNativeDriver: true, friction: 4 }),
              Animated.spring(scale, { toValue: 1.08, useNativeDriver: true, friction: 6 }),
            ]).start();
            onLongPress();
          }
        }, 500);
      },
      onPanResponderMove: (_, gs) => {
        isDragging.current = true;
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        onDragStart();
        const pageX = gs.moveX;
        const pageY = gs.moveY;
        onDragMove(pageX, pageY);
      },
      onPanResponderRelease: (_, gs) => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          friction: 5,
        }).start();
        if (!isDragging.current) {
          onTap();
        } else {
          onDragEnd();
        }
        isDragging.current = false;
      },
    }),
  ).current;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        position: 'absolute',
        width: size + 8,
        height: size + 8,
        transform: [
          { translateX: Animated.subtract(posX, size / 2 + 4) },
          { translateY: Animated.subtract(posY, size / 2 + 4) },
          { scale },
        ],
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: isDragging.current ? 100 : 1,
      }}
    >
      {/* Outer glow ring */}
      <View
        style={{
          width: size + 8,
          height: size + 8,
          borderRadius: (size + 8) / 2,
          borderWidth: isEditing ? 2.5 : 1.5,
          borderColor: isEditing ? COLORS.white + '80' : color + '35',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Circle body */}
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color + '20',
            borderWidth: 1.5,
            borderColor: color + '50',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            // subtle shadow
            shadowColor: color,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.35,
            shadowRadius: size * 0.15,
          }}
        >
          {isDM && thread.members?.length > 0 ? (
            <View
              style={{
                width: size * 0.45,
                height: size * 0.45,
                borderRadius: size * 0.225,
                backgroundColor: color + '50',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  color: COLORS.white,
                  fontSize: size * 0.2,
                  fontWeight: '700',
                }}
              >
                {getInitials(thread.members[0]?.name || 'U')}
              </Text>
            </View>
          ) : isChannel ? (
            <Ionicons
              name={
                thread.icon === 'calendar'
                  ? 'calendar-outline'
                  : thread.icon === 'flask'
                  ? 'flask-outline'
                  : thread.icon === 'leaf'
                  ? 'leaf-outline'
                  : thread.icon === 'people'
                  ? 'people-outline'
                  : 'chatbubbles-outline'
              }
              size={iconSize}
              color={color}
            />
          ) : (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                padding: 3,
                gap: 2,
              }}
            >
              {(thread.members || []).slice(0, 4).map((m: any, idx: number) => (
                <View
                  key={idx}
                  style={{
                    width: size * 0.26,
                    height: size * 0.26,
                    borderRadius: size * 0.13,
                    backgroundColor:
                      THREAD_COLORS[(idx + 3) % THREAD_COLORS.length] + '45',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.12)',
                  }}
                >
                  <Text
                    style={{
                      color: COLORS.white,
                      fontSize: size * 0.09,
                      fontWeight: '700',
                    }}
                  >
                    {getInitials(m.name || 'U')}
                  </Text>
                </View>
              ))}
              {(thread.member_emails?.length || 0) > 4 && (
                <View
                  style={{
                    width: size * 0.26,
                    height: size * 0.26,
                    borderRadius: size * 0.13,
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: COLORS.textMuted,
                      fontSize: size * 0.09,
                      fontWeight: '700',
                    }}
                  >
                    +{(thread.member_emails?.length || 0) - 4}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Label below */}
      <Text
        style={{
          color: COLORS.white,
          fontSize,
          fontWeight: '600',
          marginTop: 3,
          maxWidth: size + 20,
          textAlign: 'center',
        }}
        numberOfLines={1}
      >
        {isChannel ? `#${thread.name}` : thread.name}
      </Text>

      {/* Unread badge */}
      {(thread.unread_count || 0) > 0 && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            backgroundColor: COLORS.error,
            borderRadius: 10,
            minWidth: 20,
            height: 20,
            paddingHorizontal: 5,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: COLORS.white, fontSize: 10, fontWeight: '700' }}>
            {thread.unread_count}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

// ══════════════════════════════════════════════════════════════
//  MAIN THREAD BUBBLES SCREEN
// ══════════════════════════════════════════════════════════════
export default function ThreadBubblesScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  const [editThread, setEditThread] = useState<any>(null);
  const [addMemberSearch, setAddMemberSearch] = useState('');

  const headerH = GLASS.headerHeight + insets.top;
  const bottomPad = GLASS.tabBarHeight + GLASS.floatMargin + insets.bottom + 8;

  // Data center
  const cx = SW / 2;
  const cy = (SH - headerH - bottomPad) / 2 + headerH;

  // Queries
  const { data: threads = [] } = useQuery({
    queryKey: ['message-threads'],
    queryFn: () => base44.entities.MessageThread.list('-last_message_at', 100),
    refetchInterval: 15000,
  });

  const { data: allMembers = [] } = useQuery({
    queryKey: ['members-for-bubbles'],
    queryFn: () => base44.entities.Member.filter({}),
    enabled: !!editThread,
  });

  // ── Physics state ───────────────────────────────────────
  const bubblesRef = useRef<BubbleState[]>([]);
  const animXRefs = useRef<Map<string, Animated.Value>>(new Map());
  const animYRefs = useRef<Map<string, Animated.Value>>(new Map());
  const dragIdxRef = useRef<number | null>(null);
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);
  const frameRef = useRef<number>(0);
  const [, forceUpdate] = useState(0);

  // Initialize / update bubbles when threads change
  useEffect(() => {
    const existing = bubblesRef.current;
    const existingIds = new Set(existing.map((b) => b.id));
    const threadIds = new Set(threads.map((t: any) => t.id));

    // Remove bubbles for deleted threads
    bubblesRef.current = existing.filter((b) => threadIds.has(b.id));

    // Add bubbles for new threads
    const newThreads = threads.filter((t: any) => !existingIds.has(t.id));
    if (newThreads.length > 0) {
      const newBubbles = initBubbles(newThreads, cx, cy);
      bubblesRef.current = [...bubblesRef.current, ...newBubbles];
    }

    // Update radii for size changes
    bubblesRef.current.forEach((b) => {
      const t = threads.find((t: any) => t.id === b.id);
      if (t) {
        const newR = (CIRCLE_SIZES[t.size] || CIRCLE_SIZES.md) / 2;
        if (b.r !== newR) {
          b.r = newR;
          b.weight = newR / 60;
        }
      }
    });

    // Ensure Animated.Values exist
    bubblesRef.current.forEach((b) => {
      if (!animXRefs.current.has(b.id)) {
        animXRefs.current.set(b.id, new Animated.Value(b.x));
      }
      if (!animYRefs.current.has(b.id)) {
        animYRefs.current.set(b.id, new Animated.Value(b.y));
      }
    });

    forceUpdate((n) => n + 1);
  }, [threads, cx, cy]);

  // ── Animation loop ──────────────────────────────────────
  useEffect(() => {
    let running = true;

    const tick = () => {
      if (!running) return;
      stepPhysics(
        bubblesRef.current,
        cx,
        cy,
        dragIdxRef.current,
        dragPosRef.current,
        { top: headerH, bottom: bottomPad },
      );

      // Sync to Animated values
      bubblesRef.current.forEach((b) => {
        animXRefs.current.get(b.id)?.setValue(b.x);
        animYRefs.current.get(b.id)?.setValue(b.y);
      });

      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [cx, cy, headerH, bottomPad]);

  // ── Mutations ───────────────────────────────────────────
  const updateThreadMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      base44.entities.MessageThread.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['message-threads'] });
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: ({ threadId, member }: { threadId: string; member: any }) => {
      const t = threads.find((th: any) => th.id === threadId);
      const currentMembers = t?.members || [];
      const currentEmails = t?.member_emails || [];
      return base44.entities.MessageThread.update(threadId, {
        members: [
          ...currentMembers,
          {
            email: member.email,
            name: member.full_name || member.name || member.email,
            avatar_url: member.avatar_url || null,
          },
        ],
        member_emails: [...currentEmails, member.email],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['message-threads'] });
      queryClient.invalidateQueries({ queryKey: ['thread'] });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: ({
      threadId,
      email,
    }: {
      threadId: string;
      email: string;
    }) => {
      const t = threads.find((th: any) => th.id === threadId);
      return base44.entities.MessageThread.update(threadId, {
        members: (t?.members || []).filter((m: any) => m.email !== email),
        member_emails: (t?.member_emails || []).filter(
          (e: string) => e !== email,
        ),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['message-threads'] });
      queryClient.invalidateQueries({ queryKey: ['thread'] });
    },
  });

  // Filtered add members
  const editThreadData = editThread
    ? threads.find((t: any) => t.id === editThread.id) || editThread
    : null;
  const editMemberEmails = new Set(editThreadData?.member_emails || []);
  const filteredAddMembers = useMemo(() => {
    let pool = allMembers.filter((m: any) => !editMemberEmails.has(m.email));
    if (addMemberSearch.trim()) {
      const q = addMemberSearch.toLowerCase();
      pool = pool.filter(
        (m: any) =>
          (m.full_name || m.name || '').toLowerCase().includes(q) ||
          (m.email || '').toLowerCase().includes(q),
      );
    }
    return pool.slice(0, 15);
  }, [allMembers, addMemberSearch, editMemberEmails]);

  // ── Drag handlers per bubble ────────────────────────────
  const makeDragStart = useCallback(
    (idx: number) => () => {
      dragIdxRef.current = idx;
    },
    [],
  );

  const makeDragMove = useCallback(
    (_idx: number) => (x: number, y: number) => {
      dragPosRef.current = { x, y };
    },
    [],
  );

  const makeDragEnd = useCallback(
    () => () => {
      dragIdxRef.current = null;
      dragPosRef.current = null;
    },
    [],
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* ── Header ──────────────────────────────────────── */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: SPACING.md,
          paddingBottom: SPACING.sm,
          gap: SPACING.sm,
          zIndex: 10,
        }}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={8}
          style={{ padding: 4 }}
        >
          <Ionicons name="chevron-back" size={26} color={COLORS.white} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: COLORS.white,
              fontSize: 22,
              fontWeight: '800',
              letterSpacing: -0.5,
            }}
          >
            Threads
          </Text>
          <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
            {threads.length} conversations · drag to rearrange
          </Text>
        </View>
        {user && (
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('Community', { openCreate: true })
            }
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: RADIUS.full,
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Bubble field ───────────────────────────────────── */}
      <View style={{ flex: 1 }}>
        {threads.length === 0 && (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: SPACING.xl,
            }}
          >
            <Ionicons
              name="chatbubbles-outline"
              size={56}
              color={COLORS.textMuted}
            />
            <Text
              style={{
                color: COLORS.white,
                fontSize: 18,
                fontWeight: '700',
                marginTop: SPACING.md,
              }}
            >
              No threads yet
            </Text>
            <Text
              style={{
                color: COLORS.textMuted,
                fontSize: 14,
                marginTop: 6,
                textAlign: 'center',
              }}
            >
              Create a thread from the Messages tab
            </Text>
          </View>
        )}

        {bubblesRef.current.map((bubble, idx) => {
          const thread = threads.find((t: any) => t.id === bubble.id);
          if (!thread) return null;
          const ax = animXRefs.current.get(bubble.id);
          const ay = animYRefs.current.get(bubble.id);
          if (!ax || !ay) return null;

          return (
            <BubbleView
              key={bubble.id}
              thread={thread}
              posX={ax}
              posY={ay}
              radius={bubble.r}
              isEditing={editThread?.id === bubble.id}
              onTap={() =>
                navigation.navigate('ChatThread', {
                  threadId: thread.id,
                  threadName: thread.name,
                })
              }
              onLongPress={() => setEditThread(thread)}
              onDragStart={makeDragStart(idx)}
              onDragMove={makeDragMove(idx)}
              onDragEnd={makeDragEnd()}
            />
          );
        })}
      </View>

      {/* ── Edit Thread Modal ──────────────────────────────── */}
      <Modal
        visible={!!editThread}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setEditThread(null);
          setAddMemberSearch('');
        }}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0,0,0,0.5)',
          }}
        >
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => {
              setEditThread(null);
              setAddMemberSearch('');
            }}
          />
          <View
            style={{
              backgroundColor: COLORS.background,
              borderTopLeftRadius: RADIUS.xl,
              borderTopRightRadius: RADIUS.xl,
              borderWidth: 1,
              borderColor: 'rgba(114,124,255,0.2)',
              borderBottomWidth: 0,
              paddingBottom: Math.max(insets.bottom, SPACING.lg),
              maxHeight: SH * 0.72,
            }}
          >
            {/* Handle */}
            <View style={{ alignItems: 'center', paddingTop: SPACING.sm }}>
              <View
                style={{
                  width: 40,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: COLORS.textMuted,
                }}
              />
            </View>

            <ScrollView
              style={{ padding: SPACING.lg }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Title */}
              <Text
                style={{
                  color: COLORS.white,
                  fontSize: 20,
                  fontWeight: '700',
                  textAlign: 'center',
                  marginBottom: SPACING.lg,
                }}
              >
                {editThreadData?.name}
              </Text>

              {/* Size */}
              <Text style={styles.sectionLabel}>Bubble Size</Text>
              <View
                style={{
                  flexDirection: 'row',
                  gap: SPACING.md,
                  marginBottom: SPACING.lg,
                  justifyContent: 'center',
                }}
              >
                {(['sm', 'md', 'lg'] as const).map((s) => {
                  const sz = CIRCLE_SIZES[s];
                  const active = (editThreadData?.size || 'md') === s;
                  const c = editThreadData?.color || COLORS.primary;
                  return (
                    <TouchableOpacity
                      key={s}
                      onPress={() =>
                        editThread &&
                        updateThreadMutation.mutate({
                          id: editThread.id,
                          data: { size: s },
                        })
                      }
                      style={{ alignItems: 'center', gap: 4 }}
                    >
                      <View
                        style={{
                          width: sz * 0.5,
                          height: sz * 0.5,
                          borderRadius: sz * 0.25,
                          backgroundColor: active ? c + '35' : COLORS.cardBg,
                          borderWidth: 2,
                          borderColor: active ? c : COLORS.cardBorder,
                          alignItems: 'center',
                          justifyContent: 'center',
                          shadowColor: active ? c : 'transparent',
                          shadowOpacity: 0.4,
                          shadowRadius: 8,
                        }}
                      >
                        <Text
                          style={{
                            color: active ? COLORS.white : COLORS.textMuted,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {s.toUpperCase()}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Color */}
              <Text style={styles.sectionLabel}>Color</Text>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: SPACING.lg,
                  justifyContent: 'center',
                }}
              >
                {THREAD_COLORS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() =>
                      editThread &&
                      updateThreadMutation.mutate({
                        id: editThread.id,
                        data: { color: c },
                      })
                    }
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: c,
                      borderWidth: 2.5,
                      borderColor:
                        (editThreadData?.color || '') === c
                          ? COLORS.white
                          : 'transparent',
                      shadowColor: c,
                      shadowOpacity:
                        (editThreadData?.color || '') === c ? 0.5 : 0,
                      shadowRadius: 6,
                    }}
                  />
                ))}
              </View>

              {/* Members */}
              {editThreadData?.type !== 'channel' && (
                <>
                  <Text style={styles.sectionLabel}>
                    Members ({editThreadData?.members?.length || 0})
                  </Text>

                  {/* Current members */}
                  {(editThreadData?.members || []).map(
                    (m: any, i: number) => (
                      <View
                        key={m.email || i}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingVertical: SPACING.sm,
                          paddingHorizontal: SPACING.sm,
                          marginBottom: 2,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: SPACING.sm,
                          }}
                        >
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 16,
                              backgroundColor:
                                THREAD_COLORS[i % THREAD_COLORS.length] + '35',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 1,
                              borderColor:
                                THREAD_COLORS[i % THREAD_COLORS.length] + '50',
                            }}
                          >
                            <Text
                              style={{
                                color: COLORS.white,
                                fontSize: 11,
                                fontWeight: '700',
                              }}
                            >
                              {getInitials(m.name || 'U')}
                            </Text>
                          </View>
                          <View>
                            <Text
                              style={{
                                color: COLORS.white,
                                fontSize: 14,
                                fontWeight: '500',
                              }}
                            >
                              {m.name}
                            </Text>
                            <Text
                              style={{
                                color: COLORS.textMuted,
                                fontSize: 11,
                              }}
                            >
                              {m.email}
                            </Text>
                          </View>
                        </View>
                        {m.email !== user?.email && (
                          <TouchableOpacity
                            onPress={() =>
                              editThread &&
                              removeMemberMutation.mutate({
                                threadId: editThread.id,
                                email: m.email,
                              })
                            }
                            style={{ padding: 4 }}
                          >
                            <Ionicons
                              name="close-circle"
                              size={20}
                              color={COLORS.error + '80'}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    ),
                  )}

                  {/* Add people */}
                  <View style={{ marginTop: SPACING.md }}>
                    <TextInput
                      value={addMemberSearch}
                      onChangeText={setAddMemberSearch}
                      placeholder="Add people..."
                      placeholderTextColor={COLORS.textMuted}
                      style={{
                        backgroundColor: COLORS.inputBg,
                        borderWidth: 1,
                        borderColor: COLORS.inputBorder,
                        borderRadius: RADIUS.md,
                        paddingHorizontal: SPACING.md,
                        paddingVertical: SPACING.sm,
                        color: COLORS.white,
                        fontSize: 14,
                        marginBottom: SPACING.sm,
                      }}
                    />
                    {filteredAddMembers.map((m: any) => (
                      <TouchableOpacity
                        key={m.id}
                        onPress={() =>
                          editThread &&
                          addMemberMutation.mutate({
                            threadId: editThread.id,
                            member: m,
                          })
                        }
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingVertical: SPACING.sm,
                          paddingHorizontal: SPACING.sm,
                          marginBottom: 2,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: SPACING.sm,
                          }}
                        >
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 16,
                              backgroundColor: COLORS.cardBg,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 1,
                              borderColor: COLORS.cardBorder,
                            }}
                          >
                            <Text
                              style={{
                                color: COLORS.textSecondary,
                                fontSize: 11,
                                fontWeight: '700',
                              }}
                            >
                              {getInitials(
                                m.full_name || m.name || 'U',
                              )}
                            </Text>
                          </View>
                          <Text
                            style={{
                              color: COLORS.white,
                              fontSize: 14,
                            }}
                          >
                            {m.full_name || m.name || 'Unknown'}
                          </Text>
                        </View>
                        <View
                          style={{
                            backgroundColor: COLORS.primary + '20',
                            borderRadius: RADIUS.pill,
                            paddingHorizontal: SPACING.sm,
                            paddingVertical: 4,
                          }}
                        >
                          <Text
                            style={{
                              color: COLORS.primary,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            Add
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              {/* Open chat */}
              <TouchableOpacity
                onPress={() => {
                  const t = editThread;
                  setEditThread(null);
                  setAddMemberSearch('');
                  if (t)
                    navigation.navigate('ChatThread', {
                      threadId: t.id,
                      threadName: t.name,
                    });
                }}
                style={{
                  backgroundColor: COLORS.primary,
                  borderRadius: RADIUS.md,
                  padding: SPACING.md,
                  alignItems: 'center',
                  marginTop: SPACING.lg,
                }}
              >
                <Text
                  style={{
                    color: COLORS.white,
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  Open Conversation
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
});
