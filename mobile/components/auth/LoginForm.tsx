import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { authApi, AuthResponse } from '../../services/api';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import { FormError } from '../ui/States';
import { color, space, type } from '../../theme/tokens';

type LoginFields = { email: string; password: string };

type Props = {
  onSuccess: (token: string, user: AuthResponse['user']) => void | Promise<void>;
  onGoRegister: () => void;
};

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default function LoginForm({ onSuccess, onGoRegister }: Props) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const { control, handleSubmit, formState: { errors } } = useForm<LoginFields>({
    defaultValues: { email: '', password: '' },
  });

  const submit = async (data: LoginFields) => {
    setApiError('');
    setLoading(true);
    try {
      const res = await authApi.login(data.email, data.password);
      await onSuccess(res.token, res.user);
    } catch (e: any) {
      setApiError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <Text style={styles.title} accessibilityRole="header">{t('auth.login.title')}</Text>
      <Text style={styles.subtitle}>{t('auth.login.subtitle')}</Text>

      <Controller
        control={control}
        name="email"
        rules={{
          required: t('validation.emailRequired'),
          pattern: { value: EMAIL_RE, message: t('validation.emailInvalid') },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('auth.login.email')}
            placeholder={t('auth.login.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.email?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        rules={{ required: t('validation.passwordRequired') }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('auth.login.password')}
            placeholder="••••••••"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            returnKeyType="go"
            onSubmitEditing={handleSubmit(submit)}
            error={errors.password?.message}
          />
        )}
      />

      <FormError message={apiError} />

      <Button label={t('auth.login.submit')} onPress={handleSubmit(submit)} loading={loading} />

      <Pressable onPress={onGoRegister} style={styles.toggleRow} accessibilityRole="link">
        <Text style={styles.toggleText}>
          {t('auth.login.noAccount')}
          <Text style={styles.toggleLink}>{t('auth.login.goRegister')}</Text>
        </Text>
      </Pressable>
    </View>
  );
}

export const authFormStyles = StyleSheet.create({
  title: { ...type.display, color: color.ink, marginBottom: space.xxs },
  subtitle: { ...type.body, color: color.ink2, marginBottom: space.xl },
  toggleRow: { alignItems: 'center', marginTop: space.lg, minHeight: 48, justifyContent: 'center' },
  toggleText: { ...type.body, color: color.ink2, textAlign: 'center' },
  toggleLink: { ...type.bodyStrong, color: color.ink, textDecorationLine: 'underline' },
});

const styles = authFormStyles;
