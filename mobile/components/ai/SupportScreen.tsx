import React, { useRef, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHeaderHeight } from '@react-navigation/elements';
import { useTranslation } from 'react-i18next';
import { useSession } from '../../context/SessionContext';
import { supportApi } from '../../services/api';
import { aiErrorMessage } from '../../services/aiErrors';
import { color, layout, radius, space, type } from '../../theme/tokens';
import Button from '../ui/Button';
import { fieldStyles } from '../ui/TextField';
import AiConsentGate from './AiConsentGate';
import PilotMessage from './PilotMessage';

type ChatItem = { key: string; from: 'user' | 'pilot' | 'notice'; text: string };

export default function SupportScreen() {
  return (
    <AiConsentGate>
      <SupportChat />
    </AiConsentGate>
  );
}

function SupportChat() {
  const { t } = useTranslation();
  const { token } = useSession();
  const headerHeight = useHeaderHeight();
  const list = useRef<FlatList<ChatItem>>(null);
  const [conversationId, setConversationId] = useState<number>();
  const [items, setItems] = useState<ChatItem[]>([]);
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const append = (from: ChatItem['from'], text: string) =>
    setItems((prev) => [...prev, { key: String(prev.length), from, text }]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setDraft('');
    setError('');
    setSending(true);
    append('user', text);
    try {
      const reply = await supportApi.send(token, text, conversationId);
      setConversationId(reply.conversationId);
      append('pilot', reply.message.text);
      if (reply.ticketId !== null) append('notice', t('support.ticketCreated', { id: reply.ticketId }));
    } catch (e) {
      // The server discarded the message, so give it back for another try.
      setItems((prev) => prev.slice(0, -1));
      setDraft(text);
      setError(aiErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={headerHeight}
      >
        <FlatList
          ref={list}
          data={items}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListHeaderComponent={<PilotMessage text={t('support.intro')} />}
          ListFooterComponent={sending ? <PilotMessage busy text={t('support.typing')} /> : null}
          renderItem={({ item }) => {
            if (item.from === 'pilot') return <PilotMessage text={item.text} />;
            if (item.from === 'notice') return <Text style={styles.notice}>{item.text}</Text>;
            return (
              <View style={styles.userBubble}>
                <Text style={styles.userText}>{item.text}</Text>
              </View>
            );
          }}
        />
        <View style={styles.dock}>
          {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
          <View style={styles.composer}>
          <TextInput
            style={[fieldStyles.input, styles.input, focused && fieldStyles.focused]}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            value={draft}
            onChangeText={setDraft}
            maxLength={2000}
            multiline
            placeholder={t('support.placeholder')}
            placeholderTextColor={color.inkMuted}
            accessibilityLabel={t('support.placeholder')}
          />
          <Button label={t('support.send')} onPress={send} fullWidth={false} disabled={sending || !draft.trim()} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  listContent: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.screenPaddingH,
    paddingVertical: space.lg,
    gap: space.sm,
  },
  userBubble: {
    alignSelf: 'flex-end',
    marginStart: space.xxxl,
    backgroundColor: color.action,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  userText: { ...type.body, color: color.onAction },
  notice: {
    ...type.caption,
    color: color.successInk,
    backgroundColor: color.successTint,
    borderRadius: radius.sm,
    padding: space.sm,
    textAlign: 'center',
  },
  // Full-width bar; its content keeps to the same column as the chat.
  dock: { borderTopWidth: 1, borderTopColor: color.border, backgroundColor: color.surface },
  error: { ...type.caption, color: color.error, paddingHorizontal: layout.screenPaddingH, paddingTop: space.sm, alignSelf: 'center' },
  composer: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.xs,
    paddingHorizontal: layout.screenPaddingH,
    paddingVertical: space.sm,
  },
  input: { flex: 1, maxHeight: layout.controlHeight * 2.5 },
});
