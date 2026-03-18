import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { useAuth } from '../lib/AuthContext';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { HeaderBack } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

// ── Types ────────────────────────────────────────────────────
type ChatMessage = { role: 'user' | 'assistant'; content: string };
type Tab = 'chat' | 'journey' | 'assess';

// ── Assessment Steps Data ────────────────────────────────────
const GOALS = [
  'Healing from trauma or past experiences',
  'Personal growth and self-discovery',
  'Spiritual exploration and connection',
  'Managing depression or anxiety',
  'Breaking unhealthy patterns or addictions',
  'Enhancing creativity and consciousness',
  'Other',
];

const EXPERIENCE_LEVELS = [
  'Complete beginner — No experience',
  'Curious explorer — 1–2 experiences',
  'Intermediate — 3–10 experiences',
  'Experienced — 10+ experiences',
  'Regular practitioner',
];

const SUBSTANCES = [
  'Psilocybin (Magic Mushrooms)', 'LSD', 'Ayahuasca', 'MDMA',
  '5-MeO-DMT (Bufo)', 'San Pedro / Peyote', 'Ketamine', 'Cannabis', 'None yet',
];

const CHALLENGES = [
  'Depression', 'Anxiety', 'PTSD or trauma', 'Addiction or dependencies',
  'Grief or loss', 'Relationship issues', 'Life transitions',
  'Existential questions', 'Creative blocks', 'None in particular',
];

const SETTINGS = [
  'Clinical / Medical setting', 'Retreat or ceremonial space',
  'Private home-based', 'Nature-based outdoor', 'Open to recommendations',
];

const GROUP_PREFS = [
  'Individual / private sessions only', 'Small group (4–8 people)',
  'Larger ceremony group', 'Open to either', 'Not sure yet',
];

const TRAVEL = [
  'Local only (within my area)', 'Regional (within my state)',
  'National (anywhere in the country)', 'International (open to travel abroad)',
];

const TIMELINES = [
  'Within the next month', '1–3 months', '3–6 months',
  '6+ months', 'Just exploring options',
];

const BUDGETS = [
  'Under $1,000', '$1,000–$3,000', '$3,000–$5,000',
  '$5,000–$10,000', '$10,000+', 'Unsure / Flexible',
];

// ── Reusable Sub-Components ──────────────────────────────────

function RadioOption({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: selected ? 'rgba(50,16,252,0.2)' : 'rgba(255,255,255,0.04)',
        borderWidth: 1, borderColor: selected ? COLORS.primary : 'rgba(255,255,255,0.08)',
        borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm,
      }}
    >
      <View style={{
        width: 20, height: 20, borderRadius: 10, borderWidth: 2,
        borderColor: selected ? COLORS.primary : COLORS.textMuted,
        alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md,
      }}>
        {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary }} />}
      </View>
      <Text style={{ color: selected ? COLORS.white : 'rgba(255,255,255,0.7)', flex: 1, fontSize: 14 }}>{label}</Text>
    </TouchableOpacity>
  );
}

function CheckOption({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: checked ? 'rgba(50,16,252,0.2)' : 'rgba(255,255,255,0.04)',
        borderWidth: 1, borderColor: checked ? COLORS.primary : 'rgba(255,255,255,0.08)',
        borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm,
      }}
    >
      <View style={{
        width: 20, height: 20, borderRadius: 4, borderWidth: 2,
        borderColor: checked ? COLORS.primary : COLORS.textMuted,
        alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md,
        backgroundColor: checked ? COLORS.primary : 'transparent',
      }}>
        {checked && <Icon name="checkmark" size={14} color={COLORS.white} />}
      </View>
      <Text style={{ color: checked ? COLORS.white : 'rgba(255,255,255,0.7)', flex: 1, fontSize: 14 }}>{label}</Text>
    </TouchableOpacity>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text style={{ color: COLORS.textSecondary, fontSize: 14, fontWeight: '600', marginBottom: SPACING.md }}>
      {children}
    </Text>
  );
}

// ── Main Component ───────────────────────────────────────────
export default function ConciergeScreen({ navigation }: any) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('chat');

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={{ flex: 1 }}>
        {/* Header */}
        <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg }}>
          <HeaderBack title="Concierge" onBack={() => navigation.goBack()} />
        </View>

        {/* Tab Selector */}
        <View style={{
          flexDirection: 'row', marginHorizontal: SPACING.lg,
          marginBottom: SPACING.md, borderRadius: RADIUS.lg,
          backgroundColor: 'rgba(50,16,252,0.1)', padding: 4,
        }}>
          {([
            { key: 'chat' as Tab, label: 'AI Chat', icon: 'chatbubbles' },
            { key: 'journey' as Tab, label: 'JourneyŌM', icon: 'sparkles' },
            { key: 'assess' as Tab, label: 'Assessment', icon: 'clipboard' },
          ]).map(tab => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={{
                flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                paddingVertical: SPACING.sm + 2, borderRadius: RADIUS.md,
                backgroundColor: activeTab === tab.key ? COLORS.primary : 'transparent',
              }}
            >
              <Icon name={tab.icon} size={16} color={activeTab === tab.key ? COLORS.white : COLORS.textMuted} style={{ marginRight: 6 }} />
              <Text style={{
                color: activeTab === tab.key ? COLORS.white : COLORS.textMuted,
                fontSize: 13, fontWeight: activeTab === tab.key ? '700' : '500',
              }}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        {activeTab === 'chat' && <ChatTab user={user} />}
        {activeTab === 'journey' && <JourneyTab onStartAssessment={() => setActiveTab('assess')} />}
        {activeTab === 'assess' && <AssessmentTab user={user} onComplete={() => setActiveTab('journey')} />}
      </View>
    </KeyboardAvoidingView>
  );
}

// ═══════════════════════════════════════════════════════════════
// AI CHAT TAB
// ═══════════════════════════════════════════════════════════════

function ChatTab({ user }: { user: any }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const QUICK_PROMPTS = [
    { label: 'Upcoming Events', prompt: 'What events does District216 have coming up?' },
    { label: 'Membership Info', prompt: 'What are the membership tiers and pricing at District216?' },
    { label: 'What is D216?', prompt: 'What is District216 and what do you do?' },
    { label: 'Harm Reduction', prompt: 'What are some basic psychedelic harm reduction guidelines?' },
  ];

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { role: 'user', content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const { data } = await base44.functions.invoke('conciergeChat', {
        messages: newMessages.map(m => ({ role: m.role, content: m.content })),
      });
      const assistantMsg: ChatMessage = { role: 'assistant', content: data.reply };
      setMessages(prev => [...prev, assistantMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        role: 'assistant',
        content: 'I apologize, I\'m having trouble connecting right now. Please try again in a moment, or tap "Contact Support" below to reach our team directly.',
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  }, [messages, loading]);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages, loading]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, paddingHorizontal: SPACING.lg }}
        contentContainerStyle={{ paddingBottom: SPACING.lg, paddingTop: SPACING.sm }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Welcome Message */}
        {messages.length === 0 && (
          <View style={{ alignItems: 'center', paddingTop: SPACING.xxl, paddingBottom: SPACING.xl }}>
            <View style={{
              width: 72, height: 72, borderRadius: 36,
              backgroundColor: 'rgba(50,16,252,0.2)', alignItems: 'center', justifyContent: 'center',
              marginBottom: SPACING.lg,
            }}>
              <Icon name="sparkles" size={36} color={COLORS.secondary} />
            </View>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.sm, textAlign: 'center' }}>
              D216 AI Concierge
            </Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 20, paddingHorizontal: SPACING.xl }}>
              Ask me anything about District216, events, membership, psychedelic wellness, or the JourneyŌM experience.
            </Text>

            {/* Quick Prompts */}
            <View style={{ width: '100%', marginTop: SPACING.xxl }}>
              {QUICK_PROMPTS.map((qp, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => sendMessage(qp.prompt)}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    backgroundColor: 'rgba(50,16,252,0.1)',
                    borderWidth: 1, borderColor: 'rgba(50,16,252,0.3)',
                    borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm,
                  }}
                >
                  <Icon name="arrow-forward-circle" size={20} color={COLORS.secondary} style={{ marginRight: SPACING.md }} />
                  <Text style={{ color: COLORS.white, fontSize: 14 }}>{qp.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Messages */}
        {messages.map((msg, i) => (
          <View
            key={i}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '85%', marginBottom: SPACING.md,
            }}
          >
            {msg.role === 'assistant' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Icon name="sparkles" size={14} color={COLORS.secondary} style={{ marginRight: 4 }} />
                <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>D216 Concierge</Text>
              </View>
            )}
            <View style={{
              backgroundColor: msg.role === 'user' ? COLORS.primary : 'rgba(50,16,252,0.15)',
              borderRadius: RADIUS.lg,
              borderTopRightRadius: msg.role === 'user' ? 4 : RADIUS.lg,
              borderTopLeftRadius: msg.role === 'assistant' ? 4 : RADIUS.lg,
              padding: SPACING.md,
              borderWidth: msg.role === 'assistant' ? 1 : 0,
              borderColor: 'rgba(50,16,252,0.3)',
            }}>
              <Text style={{ color: COLORS.white, fontSize: 14, lineHeight: 21 }}>{msg.content}</Text>
            </View>
          </View>
        ))}

        {/* Typing Indicator */}
        {loading && (
          <View style={{ alignSelf: 'flex-start', maxWidth: '85%', marginBottom: SPACING.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Icon name="sparkles" size={14} color={COLORS.secondary} style={{ marginRight: 4 }} />
              <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>D216 Concierge</Text>
            </View>
            <View style={{
              backgroundColor: 'rgba(50,16,252,0.15)', borderRadius: RADIUS.lg,
              borderTopLeftRadius: 4, padding: SPACING.md,
              borderWidth: 1, borderColor: 'rgba(50,16,252,0.3)',
              flexDirection: 'row', alignItems: 'center',
            }}>
              <ActivityIndicator size="small" color={COLORS.secondary} />
              <Text style={{ color: COLORS.textMuted, marginLeft: SPACING.sm, fontSize: 13 }}>Thinking...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input Bar */}
      <View style={{
        flexDirection: 'row', alignItems: 'flex-end',
        paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
        borderTopWidth: 1, borderTopColor: 'rgba(50,16,252,0.2)',
        backgroundColor: COLORS.background,
      }}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask the concierge..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          maxLength={1000}
          style={{
            flex: 1, backgroundColor: COLORS.inputBg,
            borderWidth: 1, borderColor: COLORS.inputBorder,
            borderRadius: RADIUS.lg, paddingHorizontal: SPACING.lg,
            paddingTop: SPACING.md, paddingBottom: SPACING.md,
            color: COLORS.white, fontSize: 15, maxHeight: 100,
            marginRight: SPACING.sm,
          }}
          blurOnSubmit={false}
        />
        <TouchableOpacity
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || loading}
          style={{
            width: 44, height: 44, borderRadius: 22,
            backgroundColor: input.trim() && !loading ? COLORS.primary : 'rgba(50,16,252,0.3)',
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon name="send" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Contact Support Fallback */}
      <TouchableOpacity
        onPress={() => Linking.openURL('mailto:support@district216.com')}
        style={{ alignItems: 'center', paddingBottom: SPACING.lg }}
      >
        <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
          Need human help? <Text style={{ color: COLORS.secondary }}>Contact Support</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// JOURNEYŌM TAB
// ═══════════════════════════════════════════════════════════════

function JourneyTab({ onStartAssessment }: { onStartAssessment: () => void }) {
  const steps = [
    { icon: 'person', title: 'Take Our 5-Minute Assessment', desc: 'Help us understand your goals, needs, and where you are on your journey' },
    { icon: 'calendar', title: 'Schedule Your Consultation', desc: 'Connect with our compassionate concierge team for a personalized session' },
    { icon: 'heart', title: 'Begin Your Healing Journey', desc: 'We pair you with vetted practitioners designed for transformation' },
  ];

  const features = [
    { title: 'Personal Access to Our Team', desc: 'Get paired with the right practitioner, guide, event, or retreat' },
    { title: 'Design Your Experience', desc: 'Tailor your psychedelic journey to meet your specific goals' },
    { title: 'Curated & Vetted Network', desc: 'Access recommendations through our trusted network of practitioners' },
    { title: 'Ongoing Support', desc: 'Integration guidance and resources to support your healing journey' },
  ];

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: 100 }}
      bounces={false}
    >
      {/* Hero */}
      <View style={{ alignItems: 'center', paddingVertical: SPACING.xxl }}>
        <Icon name="sparkles" size={48} color={COLORS.primary} style={{ marginBottom: SPACING.md }} />
        <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginBottom: SPACING.sm }}>
          The JourneyŌM{'\n'}Seeker Experience
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: SPACING.xl }}>
          Personal access to our wellness concierge team
        </Text>
        <Card variant="highlighted" style={{ padding: SPACING.lg }}>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, fontStyle: 'italic', textAlign: 'center', lineHeight: 21 }}>
            Your healing journey starts with one decision — take the step toward the life you deserve.
          </Text>
        </Card>
      </View>

      {/* Steps */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg, textAlign: 'center' }}>
        Your JourneyŌM Path
      </Text>
      {steps.map((step, i) => (
        <Card key={i} style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
          <View style={{ flexDirection: 'row' }}>
            <View style={{
              width: 48, height: 48, borderRadius: 24,
              backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
              marginRight: SPACING.md,
            }}>
              <Icon name={step.icon} size={24} color={COLORS.white} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <View style={{
                  width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.primary,
                  alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm,
                }}>
                  <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: 'bold' }}>{i + 1}</Text>
                </View>
                <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600', flex: 1 }}>{step.title}</Text>
              </View>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 }}>{step.desc}</Text>
            </View>
          </View>
        </Card>
      ))}

      {/* Features */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.xl, marginBottom: SPACING.md }}>
        What You Get
      </Text>
      <Card style={{ padding: SPACING.lg, marginBottom: SPACING.xxl }}>
        {features.map((f, i) => (
          <View key={i} style={{ flexDirection: 'row', marginBottom: i < features.length - 1 ? SPACING.lg : 0 }}>
            <View style={{
              width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary,
              marginTop: 6, marginRight: SPACING.md,
            }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontWeight: '600', marginBottom: 2 }}>{f.title}</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, lineHeight: 18 }}>{f.desc}</Text>
            </View>
          </View>
        ))}
      </Card>

      {/* CTA */}
      <Button
        title="Take Our 5-Minute Assessment"
        onPress={onStartAssessment}
        size="lg"
        fullWidth
      />
      <Text style={{ color: COLORS.textMuted, fontSize: 12, textAlign: 'center', marginTop: SPACING.sm }}>
        Once we receive your assessment, we'll schedule your consultation
      </Text>
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════
// ASSESSMENT TAB (6-step wizard)
// ═══════════════════════════════════════════════════════════════

function AssessmentTab({ user, onComplete }: { user: any; onComplete: () => void }) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);
  const [isUpdate, setIsUpdate] = useState(false);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [loadingPrevious, setLoadingPrevious] = useState(true);
  const scrollRef = useRef<ScrollView>(null);
  const saveTimeoutRef = useRef<any>(null);
  const totalSteps = 6;

  const [form, setForm] = useState({
    full_name: user?.full_name || user?.email || '',
    email: user?.email || '',
    phone: '',
    primary_goal: '',
    specific_intentions: '',
    psychedelic_experience: '',
    substances_tried: [] as string[],
    current_challenges: [] as string[],
    mental_health_considerations: '',
    medications: '',
    preferred_setting: '',
    group_or_individual: '',
    travel_willingness: '',
    timeline: '',
    budget_range: '',
    additional_notes: '',
  });

  // Load existing assessment on mount
  useEffect(() => {
    const loadExisting = async () => {
      try {
        if (!user?.email) { setLoadingPrevious(false); return; }
        const members = await base44.entities.Member.filter({ created_by: user.email });
        if (members.length > 0 && members[0].assessment_data) {
          const saved = JSON.parse(members[0].assessment_data);
          setForm(prev => ({ ...prev, ...saved }));
          setIsUpdate(true);
          setMemberId(members[0].id);
        } else if (members.length > 0) {
          setMemberId(members[0].id);
        }
      } catch {
        // Silently continue with empty form
      } finally {
        setLoadingPrevious(false);
      }
    };
    loadExisting();
  }, [user?.email]);

  // Auto-save on form change (debounced 1.5s)
  const autoSave = useCallback(async (formData: typeof form) => {
    try {
      const email = formData.email || user?.email;
      if (!email) return;
      const members = await base44.entities.Member.filter({ created_by: user?.email || email });
      if (members.length > 0) {
        await base44.entities.Member.update(members[0].id, {
          assessment_data: JSON.stringify(formData),
        });
        if (!memberId) setMemberId(members[0].id);
      }
    } catch {
      // Silent auto-save failure
    }
  }, [user?.email, memberId]);

  const set = (field: string, value: any) => {
    setForm(prev => {
      const next = { ...prev, [field]: value };
      // Debounced auto-save
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => autoSave(next), 1500);
      return next;
    });
  };

  const toggleArr = (field: string, value: string) => {
    setForm(prev => {
      const arr = (prev as any)[field] as string[];
      const next = { ...prev, [field]: arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value] };
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => autoSave(next), 1500);
      return next;
    });
  };

  const goNext = () => { if (step < totalSteps) { setStep(step + 1); scrollRef.current?.scrollTo({ y: 0 }); } };
  const goBack = () => { if (step > 1) { setStep(step - 1); scrollRef.current?.scrollTo({ y: 0 }); } };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const existing = await base44.entities.Member.filter({ email: form.email });
      if (existing.length > 0) {
        await base44.entities.Member.update(existing[0].id, {
          bio: 'JourneyŌM Assessment Completed',
          interests: form.substances_tried,
          assessment_data: JSON.stringify(form),
        });
      } else {
        await base44.entities.Member.create({
          email: form.email,
          full_name: form.full_name,
          bio: 'JourneyŌM Assessment Completed',
          interests: form.substances_tried,
          assessment_data: JSON.stringify(form),
        });
      }
      setComplete(true);
    } catch {
      Alert.alert('Error', 'Failed to submit assessment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPrevious) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ color: COLORS.textSecondary, marginTop: SPACING.md }}>Loading your assessment...</Text>
      </View>
    );
  }

  if (complete) {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: SPACING.lg, alignItems: 'center', paddingTop: SPACING.xxxl * 2 }}>
        <View style={{
          width: 80, height: 80, borderRadius: 40,
          backgroundColor: 'rgba(34,197,94,0.2)', alignItems: 'center', justifyContent: 'center',
          marginBottom: SPACING.xl,
        }}>
          <Icon name="checkmark-circle" size={56} color={COLORS.success} />
        </View>
        <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: 'bold', marginBottom: SPACING.md, textAlign: 'center' }}>
          {isUpdate ? 'Assessment Updated!' : 'Assessment Complete!'}
        </Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 21, marginBottom: SPACING.xxl, paddingHorizontal: SPACING.lg }}>
          {isUpdate
            ? 'Your assessment has been updated. Our concierge team will review your latest responses.'
            : 'Thank you for sharing your journey with us. Our concierge team will review your responses and reach out within 24–48 hours to schedule your personalized consultation.'}
        </Text>

        <Card style={{ padding: SPACING.lg, marginBottom: SPACING.xxl, width: '100%' }}>
          {[
            { icon: 'mail', text: 'Check your email for confirmation' },
            { icon: 'chatbubbles', text: "We'll contact you soon to schedule" },
            { icon: 'sparkles', text: 'Your healing journey starts here' },
          ].map((item, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: i < 2 ? SPACING.md : 0 }}>
              <Icon name={item.icon} size={18} color={COLORS.secondary} style={{ marginRight: SPACING.md }} />
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>{item.text}</Text>
            </View>
          ))}
        </Card>

        <Button title="Done" onPress={onComplete} fullWidth />
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Progress */}
      <View style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.xs }}>
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>JourneyŌM Assessment</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {isUpdate && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: SPACING.sm }}>
                <Icon name="cloud-done" size={12} color={COLORS.success} style={{ marginRight: 3 }} />
                <Text style={{ color: COLORS.success, fontSize: 11 }}>Saved</Text>
              </View>
            )}
            <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Step {step} of {totalSteps}</Text>
          </View>
        </View>
        <View style={{ height: 4, backgroundColor: 'rgba(50,16,252,0.2)', borderRadius: 2 }}>
          <View style={{ height: 4, width: `${(step / totalSteps) * 100}%`, backgroundColor: COLORS.primary, borderRadius: 2 }} />
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Step 1: Contact Info */}
        {step === 1 && (
          <View>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.lg }}>Contact Information</Text>
            <Input label="Full Name *" value={form.full_name} onChangeText={(v: string) => set('full_name', v)} placeholder="Your full name" containerStyle={{ marginBottom: SPACING.md }} />
            <Input label="Email *" value={form.email} onChangeText={(v: string) => set('email', v)} placeholder="your@email.com" keyboardType="email-address" autoCapitalize="none" containerStyle={{ marginBottom: SPACING.md }} />
            <Input label="Phone Number" value={form.phone} onChangeText={(v: string) => set('phone', v)} placeholder="(555) 123-4567" keyboardType="phone-pad" />
          </View>
        )}

        {/* Step 2: Goals */}
        {step === 2 && (
          <View>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.lg }}>Your Goals & Intentions</Text>
            <SectionLabel>What is your primary goal? *</SectionLabel>
            {GOALS.map(g => <RadioOption key={g} label={g} selected={form.primary_goal === g} onPress={() => set('primary_goal', g)} />)}
            <Input
              label="Tell us more about your specific intentions"
              value={form.specific_intentions}
              onChangeText={(v: string) => set('specific_intentions', v)}
              placeholder="What are you hoping to explore or heal?"
              multiline numberOfLines={3}
              style={{ height: 80, textAlignVertical: 'top' }}
              containerStyle={{ marginTop: SPACING.md }}
            />
          </View>
        )}

        {/* Step 3: Experience */}
        {step === 3 && (
          <View>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.lg }}>Your Experience Level</Text>
            <SectionLabel>How would you describe your psychedelic experience? *</SectionLabel>
            {EXPERIENCE_LEVELS.map(e => <RadioOption key={e} label={e} selected={form.psychedelic_experience === e} onPress={() => set('psychedelic_experience', e)} />)}
            <SectionLabel>Which substances have you worked with?</SectionLabel>
            {SUBSTANCES.map(s => <CheckOption key={s} label={s} checked={form.substances_tried.includes(s)} onPress={() => toggleArr('substances_tried', s)} />)}
          </View>
        )}

        {/* Step 4: Current State */}
        {step === 4 && (
          <View>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.lg }}>Your Current State</Text>
            <SectionLabel>What challenges are you currently facing?</SectionLabel>
            {CHALLENGES.map(c => <CheckOption key={c} label={c} checked={form.current_challenges.includes(c)} onPress={() => toggleArr('current_challenges', c)} />)}
            <Input
              label="Mental health considerations (confidential)"
              value={form.mental_health_considerations}
              onChangeText={(v: string) => set('mental_health_considerations', v)}
              placeholder="Any diagnoses, therapy history, or relevant info"
              multiline style={{ height: 70, textAlignVertical: 'top' }}
              containerStyle={{ marginTop: SPACING.md, marginBottom: SPACING.md }}
            />
            <Input
              label="Current medications (if any)"
              value={form.medications}
              onChangeText={(v: string) => set('medications', v)}
              placeholder="List any medications"
            />
          </View>
        )}

        {/* Step 5: Preferences */}
        {step === 5 && (
          <View>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.lg }}>Your Preferences</Text>
            <SectionLabel>Preferred setting *</SectionLabel>
            {SETTINGS.map(s => <RadioOption key={s} label={s} selected={form.preferred_setting === s} onPress={() => set('preferred_setting', s)} />)}
            <SectionLabel>Group or individual sessions? *</SectionLabel>
            {GROUP_PREFS.map(g => <RadioOption key={g} label={g} selected={form.group_or_individual === g} onPress={() => set('group_or_individual', g)} />)}
            <SectionLabel>Are you willing to travel? *</SectionLabel>
            {TRAVEL.map(t => <RadioOption key={t} label={t} selected={form.travel_willingness === t} onPress={() => set('travel_willingness', t)} />)}
          </View>
        )}

        {/* Step 6: Timeline & Commitment */}
        {step === 6 && (
          <View>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: '600', marginBottom: SPACING.lg }}>Timeline & Commitment</Text>
            <SectionLabel>When are you hoping to begin? *</SectionLabel>
            {TIMELINES.map(t => <RadioOption key={t} label={t} selected={form.timeline === t} onPress={() => set('timeline', t)} />)}
            <SectionLabel>Budget range *</SectionLabel>
            {BUDGETS.map(b => <RadioOption key={b} label={b} selected={form.budget_range === b} onPress={() => set('budget_range', b)} />)}
            <Input
              label="Anything else you'd like us to know?"
              value={form.additional_notes}
              onChangeText={(v: string) => set('additional_notes', v)}
              placeholder="Questions, concerns, or additional context..."
              multiline style={{ height: 80, textAlignVertical: 'top' }}
              containerStyle={{ marginTop: SPACING.md }}
            />
          </View>
        )}
      </ScrollView>

      {/* Navigation Buttons */}
      <View style={{
        flexDirection: 'row', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
        borderTopWidth: 1, borderTopColor: 'rgba(50,16,252,0.2)',
        backgroundColor: COLORS.background, gap: SPACING.md,
      }}>
        {step > 1 && (
          <Button title="Back" onPress={goBack} variant="outline" style={{ flex: 0.4 }} disabled={submitting} />
        )}
        {step < totalSteps ? (
          <Button title="Next" onPress={goNext} style={{ flex: 1 }} />
        ) : (
          <Button
            title={submitting ? (isUpdate ? 'Updating...' : 'Submitting...') : (isUpdate ? 'Update Assessment' : 'Submit Assessment')}
            onPress={handleSubmit}
            loading={submitting}
            disabled={submitting}
            style={{ flex: 1 }}
          />
        )}
      </View>
    </View>
  );
}
