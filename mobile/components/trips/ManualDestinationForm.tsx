import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSession } from '../../context/SessionContext';
import { destinationsApi, Destination } from '../../services/api';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import { FormError } from '../ui/States';
import { space } from '../../theme/tokens';

type Props = {
  /** Links the new destination to the trip; throws with a user-facing message. */
  onCreated: (destination: Destination) => Promise<void>;
};

type AddDestinationFields = {
  city: string;
  country: string;
  countryCode: string;
  latitude: string;
  longitude: string;
  timezone: string;
};

/**
 * Fallback when Places search is unavailable or doesn't know the place:
 * every field typed by hand.
 */
export default function ManualDestinationForm({ onCreated }: Props) {
  const { t } = useTranslation();
  const { token } = useSession();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const { control, handleSubmit, formState: { errors } } = useForm<AddDestinationFields>({
    defaultValues: { city: '', country: '', countryCode: '', latitude: '', longitude: '', timezone: '' },
  });

  const submit = async (data: AddDestinationFields) => {
    setApiError('');
    setLoading(true);
    try {
      const destination = await destinationsApi.create(token, {
        city: data.city.trim(),
        country: data.country.trim(),
        countryCode: data.countryCode.toUpperCase(),
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        timezone: data.timezone.trim(),
      });
      await onCreated(destination);
    } catch (e: any) {
      setApiError(e.message ?? t('addDestination.createError'));
    } finally {
      setLoading(false);
    }
  };

  const coordinate = (limit: number, message: string) => (v: string) => {
    const n = Number(v);
    return (v.trim() !== '' && !Number.isNaN(n) && Math.abs(n) <= limit) || message;
  };

  return (
    <View>

      <Controller
        control={control}
        name="city"
        rules={{ required: t('addDestination.cityRequired') }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('addDestination.city')}
            placeholder={t('addDestination.cityPlaceholder')}
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.city?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="country"
        rules={{ required: t('addDestination.countryRequired') }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('addDestination.country')}
            placeholder={t('addDestination.countryPlaceholder')}
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.country?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="countryCode"
        rules={{
          required: t('common.required'),
          pattern: { value: /^[A-Za-z]{2}$/, message: t('addDestination.countryCodeInvalid') },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('addDestination.countryCode')}
            placeholder="IT"
            autoCapitalize="characters"
            maxLength={2}
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.countryCode?.message}
          />
        )}
      />

      <View style={styles.row}>
        <View style={styles.col}>
          <Controller
            control={control}
            name="latitude"
            rules={{ validate: coordinate(90, t('addDestination.latitudeRange')) }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label={t('addDestination.latitude')}
                placeholder="41.9028"
                keyboardType="numbers-and-punctuation"
                onChangeText={onChange}
                onBlur={onBlur}
                value={value}
                error={errors.latitude?.message}
              />
            )}
          />
        </View>
        <View style={styles.col}>
          <Controller
            control={control}
            name="longitude"
            rules={{ validate: coordinate(180, t('addDestination.longitudeRange')) }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label={t('addDestination.longitude')}
                placeholder="12.4964"
                keyboardType="numbers-and-punctuation"
                onChangeText={onChange}
                onBlur={onBlur}
                value={value}
                error={errors.longitude?.message}
              />
            )}
          />
        </View>
      </View>

      <Controller
        control={control}
        name="timezone"
        rules={{ required: t('addDestination.timezoneRequired') }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('addDestination.timezone')}
            placeholder="Europe/Rome"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={onChange}
            onBlur={onBlur}
            value={value}
            error={errors.timezone?.message}
          />
        )}
      />

      <FormError message={apiError} />

      <Button label={t('addDestination.submit')} onPress={handleSubmit(submit)} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  col: { flex: 1 },
});
