import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { CustomIcon } from '@/components/ui/custom-icon';
import { Ionicons } from '@/components/ui/icon';
import { Surface } from '@/components/ui/surface';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import {
  UNIFIED_DISCLAIMER,
  UNIFIED_PLACEHOLDER,
  UNIFIED_SUGGESTIONS,
  getAssistantSubtitle,
  getUnifiedGreeting,
  type AssistantPersona,
  type AssistantVehicleOption,
} from '@/features/ai-assistant/constants';
import {
  askAssistant,
  type ChatMessage,
} from '@/features/ai-assistant/service';
import { useAppTheme, useThemedStyles, type AppTheme } from '@/theme';

interface AssistantChatProps {
  persona: AssistantPersona;
  requestId?: string;
  vehicles?: AssistantVehicleOption[];
  showBack?: boolean;
}

interface DisplayMessage extends ChatMessage {
  id: string;
  time: string;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function makeMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function TypingDot({ delayMs }: { delayMs: number }) {
  const styles = useThemedStyles(createStyles);
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 0.85 : 0.35);

  useEffect(() => {
    if (reduceMotion) {
      opacity.set(0.85);
      return;
    }
    opacity.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 360 }),
            withTiming(0.3, { duration: 360 }),
          ),
          -1,
          false,
        ),
      ),
    );
  }, [delayMs, opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return <Animated.View style={[styles.typingDot, animatedStyle]} />;
}

/**
 * Layar chat AI terpadu bergaya clean mobile messaging (header ringkas,
 * avatar rata atas sejajar sudut bubble, tanpa klutter mode/chip, & input mengambang).
 */
export function AssistantChat({
  persona,
  requestId,
  vehicles,
  showBack = true,
}: AssistantChatProps) {
  const router = useRouter();
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<DisplayMessage>>(null);

  const greeting = getUnifiedGreeting(persona);
  const suggestions = UNIFIED_SUGGESTIONS[persona];

  const scrollToEnd = (animated = true) => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated }), 90);
  };

  const resetThread = () => {
    if (sending) return;
    setMessages([]);
    setFailedPrompt(null);
    setInput('');
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(persona === 'mechanic' ? '/(mechanic)/(tabs)' : '/(client)/(tabs)');
  };

  const buildBackgroundVehicleContext = () => {
    const primary = vehicles?.[0];
    if (!primary) return undefined;
    if (!primary.type) return primary.label;
    const typeLabel =
      primary.type === 'motor'
        ? 'Sepeda motor'
        : primary.type === 'mobil'
          ? 'Mobil'
          : primary.type;
    return `${typeLabel} — ${primary.label}`;
  };

  const runCompletion = async (history: DisplayMessage[], lastUserText: string) => {
    setSending(true);
    setFailedPrompt(null);
    try {
      const apiMessages: ChatMessage[] = history.map(({ role, content }) => ({
        role,
        content,
      }));
      const reply = await askAssistant(apiMessages, {
        requestId,
        vehicle: buildBackgroundVehicleContext(),
        mode: 'general',
        persona,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: makeMessageId(),
          role: 'assistant',
          content: reply,
          time: nowTimeLabel(),
        },
      ]);
    } catch (e) {
      setFailedPrompt(lastUserText);
      showToast({
        tone: 'danger',
        title: 'AI tidak tersedia',
        message: e instanceof Error ? e.message : 'Coba lagi nanti.',
      });
    } finally {
      setSending(false);
      scrollToEnd();
    }
  };

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || sending) return;

    const next: DisplayMessage[] = [
      ...messages,
      {
        id: makeMessageId(),
        role: 'user',
        content,
        time: nowTimeLabel(),
      },
    ];
    setMessages(next);
    setInput('');
    await runCompletion(next, content);
  };

  const retryLast = async () => {
    if (sending || !failedPrompt) return;
    await runCompletion(messages, failedPrompt);
  };

  const listFooter = sending ? (
    <View style={styles.messageRow}>
      <CustomIcon
        name="ai-assistant"
        size={20}
        badge="circle"
        badgeSize={32}
        badgeTone="brand"
      />
      <View style={[styles.bubble, styles.assistant, styles.typingBubble]}>
        <TypingDot delayMs={0} />
        <TypingDot delayMs={150} />
        <TypingDot delayMs={300} />
      </View>
    </View>
  ) : undefined;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + theme.spacing.xs }]}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            hitSlop={6}
            onPress={handleBack}
            style={({ pressed }) => [styles.headerBack, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={22} color={theme.colors.textPrimary} />
          </Pressable>
        ) : null}

        <CustomIcon
          name="ai-assistant"
          size={22}
          badge="circle"
          badgeSize={36}
          badgeTone="brand"
        />

        <View style={styles.headerCopy}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            MontirGo AI
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {getAssistantSubtitle(persona)}
          </AppText>
        </View>

        {messages.length > 0 && !sending ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mulai percakapan baru"
            hitSlop={6}
            onPress={resetThread}
            style={({ pressed }) => [styles.newChatBtn, pressed && styles.pressed]}
          >
            <Ionicons name="create-outline" size={20} color={theme.colors.textPrimary} />
          </Pressable>
        ) : null}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={72}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={[
            styles.listContent,
            messages.length === 0 && styles.listContentEmpty,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={listFooter}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <CustomIcon
                name="ai-assistant"
                size={36}
                badge="circle"
                badgeSize={60}
                badgeTone="brand"
              />
              <View style={styles.emptyText}>
                <AppText variant="h2" style={styles.centeredText}>
                  {greeting.title}
                </AppText>
                <AppText variant="body" tone="secondary" style={styles.centeredText}>
                  {greeting.subtitle}
                </AppText>
              </View>

              <View style={styles.suggestionsGrid}>
                {suggestions.map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    accessibilityRole="button"
                    onPress={() => void send(suggestion)}
                    style={({ pressed }) => [styles.suggestionChip, pressed && styles.pressed]}
                  >
                    <AppText variant="caption" tone="primary" style={styles.suggestionText}>
                      {suggestion}
                    </AppText>
                  </Pressable>
                ))}
              </View>

              <AppText variant="caption" tone="muted" style={styles.disclaimerText}>
                {UNIFIED_DISCLAIMER}
              </AppText>
            </View>
          }
          renderItem={({ item }) => {
            const isUser = item.role === 'user';
            return (
              <View style={[styles.messageRow, isUser && styles.messageRowUser]}>
                {!isUser ? (
                  <CustomIcon
                    name="ai-assistant"
                    size={20}
                    badge="circle"
                    badgeSize={32}
                    badgeTone="brand"
                  />
                ) : null}
                <View style={[styles.bubble, isUser ? styles.user : styles.assistant]}>
                  <AppText variant="body" tone={isUser ? 'inverse' : 'primary'}>
                    {item.content}
                  </AppText>
                  <AppText
                    variant="overline"
                    style={[
                      styles.timeText,
                      isUser ? styles.timeUser : styles.timeAssistant,
                    ]}
                  >
                    {item.time}
                  </AppText>
                </View>
              </View>
            );
          }}
        />

        {failedPrompt && !sending ? (
          <View style={styles.retryWrap}>
            <Surface variant="subtle" padding="sm" style={styles.retryCard}>
              <Ionicons
                name="cloud-offline-outline"
                size={18}
                color={theme.colors.statusDangerFg}
              />
              <AppText variant="caption" tone="danger" style={styles.flexCopy}>
                Gagal terhubung ke AI. Pertanyaanmu masih tersimpan.
              </AppText>
              <Button
                label="Coba Lagi"
                size="compact"
                shape="pill"
                variant="outlineBrand"
                onPress={() => void retryLast()}
              />
            </Surface>
          </View>
        ) : null}

        <View
          style={[
            styles.composerWrap,
            { paddingBottom: Math.max(insets.bottom + 14, 22) },
          ]}
        >
          <View style={styles.composerRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={UNIFIED_PLACEHOLDER}
              placeholderTextColor={theme.colors.textMuted}
              selectionColor={theme.colors.borderFocus}
              style={styles.input}
              multiline
              editable={!sending}
              onSubmitEditing={() => void send(input)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kirim pertanyaan"
              disabled={sending || !input.trim()}
              onPress={() => void send(input)}
              style={({ pressed }) => [
                styles.send,
                (sending || !input.trim()) && styles.sendDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="arrow-up" size={20} color={theme.colors.actionPrimaryFg} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgCanvas,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.bgSurface,
    paddingHorizontal: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.dividerHairline,
  },
  headerBack: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginLeft: -theme.spacing.xs,
  },
  headerCopy: {
    flex: 1,
    gap: 1,
  },
  newChatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  flex: { flex: 1 },
  flexCopy: { flex: 1 },
  list: { flex: 1 },
  listContent: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center' as const,
  },
  emptyWrap: {
    alignItems: 'center' as const,
    gap: theme.spacing.lg,
    paddingHorizontal: theme.spacing.sm,
  },
  emptyText: {
    alignItems: 'center' as const,
    gap: theme.spacing.xs,
  },
  centeredText: {
    textAlign: 'center' as const,
  },
  suggestionsGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
  },
  suggestionChip: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  suggestionText: {
    fontFamily: theme.fontFamily.medium,
  },
  disclaimerText: {
    textAlign: 'center' as const,
    paddingHorizontal: theme.spacing.md,
  },
  messageRow: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: theme.spacing.sm,
    marginVertical: 5,
  },
  messageRowUser: {
    justifyContent: 'flex-end' as const,
  },
  bubble: {
    maxWidth: '80%' as const,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xs,
    borderRadius: theme.radii.lg,
    gap: 4,
  },
  user: {
    backgroundColor: theme.colors.actionPrimaryBg,
    borderTopRightRadius: 4,
  },
  assistant: {
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderTopLeftRadius: 4,
  },
  typingBubble: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    paddingVertical: theme.spacing.md,
  },
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: theme.colors.actionPrimaryBg,
  },
  timeText: {
    ...theme.tabularNums,
    alignSelf: 'flex-end' as const,
    textTransform: 'none' as const,
  },
  timeUser: {
    color: theme.colors.textInverseMuted,
  },
  timeAssistant: {
    color: theme.colors.textMuted,
  },
  retryWrap: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingBottom: theme.spacing.xs,
  },
  retryCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    borderColor: theme.colors.statusDangerBorder,
  },
  composerWrap: {
    paddingHorizontal: theme.spacing.screenPadding,
    paddingTop: theme.spacing.xs,
    backgroundColor: theme.colors.bgCanvas,
  },
  composerRow: {
    flexDirection: 'row' as const,
    alignItems: 'flex-end' as const,
    gap: theme.spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: theme.colors.borderDefault,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    fontFamily: theme.fontFamily.regular,
    fontSize: 15,
    lineHeight: 20,
    color: theme.colors.textPrimary,
    minHeight: theme.touchTarget.min,
    maxHeight: 116,
  },
  send: {
    width: theme.touchTarget.min,
    height: theme.touchTarget.min,
    borderRadius: theme.touchTarget.min / 2,
    backgroundColor: theme.colors.actionPrimaryBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sendDisabled: { opacity: 0.4 },
  pressed: { opacity: 0.78 },
});
