import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../context/SessionContext';
import { tripsApi } from '../../services/api';
import Screen from '../ui/Screen';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import DateField, { toUtcDate } from '../ui/DateField';
import { FormError } from '../ui/States';
import { color, space, type } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateTrip'>;

type CreateTripFields = {
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
};

export default function CreateTripScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { token, userId } = useSession();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const { control, handleSubmit, watch, formState: { errors } } = useForm<CreateTripFields>({
    defaultValues: { name: '', startDate: '', endDate: '' },
  });
  const startDate = watch('startDate');

  const submit = async (data: CreateTripFields) => {
    setApiError('');
    setLoading(true);
    try {
      await tripsApi.create(token, {
        name: data.name.trim(),
        startDate: toUtcDate(data.startDate).toISOString(),
        endDate: toUtcDate(data.endDate).toISOString(),
        ownerId: userId,
      });
      navigation.goBack();
    } catch (e: any) {
      setApiError(e.message ?? t('createTrip.createError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen form>
      <Text style={styles.title} accessibilityRole="header">{t('createTrip.title')}</Text>
      <Text style={styles.subtitle}>{t('createTrip.subtitle')}</Text>

      <Controller
        control={control}
        name="name"
        rules={{
          required: t('createTrip.nameRequired'),
          minLength: { value: 2, message: t('validation.minChars', { count: 2 }) },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('createTrip.name')}
            placeholder={t('createTrip.namePlaceholder')}
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.name?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="startDate"
        rules={{ required: t('createTrip.startRequired') }}
        render={({ field: { onChange, onBlur, value } }) => (
          <DateField
            label={t('createTrip.startDate')}
            placeholder={t('createTrip.datePlaceholder')}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            error={errors.startDate?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="endDate"
        rules={{
          required: t('createTrip.endRequired'),
          validate: (v) => !startDate || v >= startDate || t('createTrip.endBeforeStart'),
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <DateField
            label={t('createTrip.endDate')}
            placeholder={t('createTrip.datePlaceholder')}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            minimumDate={startDate || undefined}
            error={errors.endDate?.message}
          />
        )}
      />

      <FormError message={apiError} />

      <Button label={t('createTrip.submit')} onPress={handleSubmit(submit)} loading={loading} />
      <Button label={t('common.cancel')} onPress={() => navigation.goBack()} variant="text" style={styles.cancel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: color.ink, marginBottom: space.xxs },
  subtitle: { ...type.body, color: color.ink2, marginBottom: space.xl },
  cancel: { marginTop: space.sm },
});
