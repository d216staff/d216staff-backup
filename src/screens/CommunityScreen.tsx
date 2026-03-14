import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, FlatList } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { TabBar } from '../components/ui/Common';
import { format } from 'date-fns';

const CHANNELS = [
  { key: 'general', label: 'General' },
  { key: 'events', label: 'Events' },
  { key: 'research', label: 'Research' },
  { key: 'integration', label: 'Integration' },
  { key: 'local_meetups', label: 'Meetups' },
];

export default function CommunityScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeChannel, setActiveChannel] = useState('general');
  const [message, setMessage] = useState('');

  const { data: messages = [], refetch } = useQuery({
    queryKey: ['chat-messages', activeChannel],
    queryFn: () => base44.entities.ChatMessage.filter({ channel: activeChannel }),
    refetchInterval: 10000,
  });

  const sendMessageMutation = useMutation({
    mutationFn: (text: string) =>
      base44.entities.ChatMessage.create({
        channel: activeChannel,
        message: text,
        user_name: user?.full_name || user?.email || 'Anon',
        user_email: user?.email,
        created_at: new Date().toISOString(),
      }),
    onSuccess: () => {
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['chat-messages', activeChannel] });
    },
  });

  const sortedMessages = [...messages].sort(
    (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View style={{ padding: SPACING.lg, paddingBottom: 0 }}>
        <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: 'bold', marginBottom: SPACING.md }}>
          Community
        </Text>
        <TabBar tabs={CHANNELS} activeTab={activeChannel} onTabChange={setActiveChannel} />
      </View>

      <FlatList
        data={sortedMessages}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
        renderItem={({ item }: any) => (
          <View
            style={{
              marginBottom: SPACING.md,
              alignSelf: item.user_email === user?.email ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
            }}
          >
            <Card variant={item.user_email === user?.email ? 'highlighted' : 'default'}>
              <Text style={{ color: COLORS.primaryLight, fontSize: 12, fontWeight: '600', marginBottom: 2 }}>
                {item.user_name}
              </Text>
              <Text style={{ color: COLORS.white, fontSize: 14, lineHeight: 20 }}>
                {item.message}
              </Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: SPACING.xs }}>
                {item.created_at ? format(new Date(item.created_at), 'h:mm a') : ''}
              </Text>
            </Card>
          </View>
        )}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', padding: SPACING.xxxl }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 16 }}>No messages yet</Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: SPACING.sm }}>
              Start the conversation!
            </Text>
          </View>
        }
      />

      {/* Message Input */}
      <View
        style={{
          padding: SPACING.lg,
          borderTopWidth: 1,
          borderTopColor: COLORS.cardBorder,
          backgroundColor: COLORS.backgroundLight,
          flexDirection: 'row',
          alignItems: 'center',
          gap: SPACING.sm,
        }}
      >
        {user ? (
          <>
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.textMuted}
              style={{
                flex: 1,
                backgroundColor: COLORS.inputBg,
                borderWidth: 1,
                borderColor: COLORS.inputBorder,
                borderRadius: RADIUS.md,
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.md,
                color: COLORS.white,
                fontSize: 15,
              }}
              multiline
            />
            <TouchableOpacity
              onPress={() => {
                if (message.trim()) sendMessageMutation.mutate(message.trim());
              }}
              style={{
                backgroundColor: COLORS.primary,
                borderRadius: RADIUS.md,
                padding: SPACING.md,
              }}
            >
              <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }}>Send</Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={{ color: COLORS.textSecondary, fontSize: 14, flex: 1, textAlign: 'center', paddingVertical: SPACING.sm }}>Sign in to join the conversation</Text>
        )}
      </View>
    </View>
  );
}
