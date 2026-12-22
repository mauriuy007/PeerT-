import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { authApi, AuthResponse } from '../../services/api';
import { emailLanguage } from '../../i18n';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import { FormError } from '../ui/States';
import { authFormStyles as styles, EMAIL_RE } from './LoginForm';
import { space } from '../../theme/tokens';

type RegisterFields = {
  name: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type Props = {
  /** `justRegistered` lets the app open email verification right after sign-up. */
  onSuccess: (token: string, user: AuthResponse['user'], opts?: { justRegistered?: boolean }) => void | Promise<void>;
  onGoLogin: () => void;
};

export default function RegisterForm({ onSuccess, onGoLogin }: Props) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const { control, handleSubmit, watch, formState: { errors } } = useForm<RegisterFields>({
    defaultValues: { name: '', lastName: '', email: '', password: '', confirmPassword: '' },
  });

  const password = watch('password');

  const submit = async (data: RegisterFields) => {
    setApiError('');
    setLoading(true);
    try {
      const res = await authApi.register(data.name, data.lastName, data.email, data.password, emailLanguage());
      await onSuccess(res.token, res.user, { justRegistered: true });
    } catch (e: any) {
      setApiError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const nameRules = {
    required: t('common.required'),
    minLength: { value: 2, message: t('validation.minChars', { count: 2 }) },
  };

  return (
    <View>
      <Text style={styles.title} accessibilityRole="header">{t('auth.register.title')}</Text>
      <Text style={styles.subtitle}>{t('auth.register.subtitle')}</Text>

      {/* Stacked rather than side by side so long labels survive +40% expansion. */}
      <Controller
        control={control}
        name="name"
        rules={nameRules}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('auth.register.firstName')}
            placeholder={t('auth.register.firstNamePlaceholder')}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.name?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="lastName"
        rules={nameRules}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('auth.register.lastName')}
            placeholder={t('auth.register.lastNamePlaceholder')}
            autoCapitalize="words"
            autoComplete="family-name"
            textContentType="familyName"
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.lastName?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="email"
        rules={{
          required: t('validation.emailRequired'),
          pattern: { value: EMAIL_RE, message: t('validation.emailInvalid') },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('auth.register.email')}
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
        rules={{
          required: t('validation.passwordRequired'),
          minLength: { value: 8, message: t('validation.passwordMin', { count: 8 }) },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('auth.register.password')}
            placeholder="••••••••"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.password?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="confirmPassword"
        rules={{
          required: t('validation.confirmRequired'),
          validate: (v) => v === password || t('validation.passwordsDontMatch'),
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('auth.register.confirmPassword')}
            placeholder="••••••••"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            returnKeyType="go"
            onSubmitEditing={handleSubmit(submit)}
            error={errors.confirmPassword?.message}
          />
        )}
      />

      <FormError message={apiError} />

      <View style={local.submit}>
        <Button label={t('auth.register.submit')} onPress={handleSubmit(submit)} loading={loading} />
      </View>

      <Pressable onPress={onGoLogin} style={styles.toggleRow} accessibilityRole="link">
        <Text style={styles.toggleText}>
          {t('auth.register.haveAccount')}
          <Text style={styles.toggleLink}>{t('auth.register.goLogin')}</Text>
        </Text>
      </Pressable>
    </View>
  );
}

const local = StyleSheet.create({
  submit: { marginTop: space.xxs },
});
