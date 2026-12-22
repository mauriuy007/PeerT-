import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { fieldStyles } from './TextField';
import { formatDate } from '../../i18n/format';
import { currentLocaleTag } from '../../i18n';
import { color, layout, space, type } from '../../theme/tokens';

/**
 * Calendar-date field. The value is a plain `YYYY-MM-DD` string; the picker runs
 * in UTC so the chosen day maps to UTC midnight, which is how the API stores
 * trip dates. That keeps the day stable in every device time zone.
 */
export function toUtcDate(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toDayString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function todayString(): string {
  const now = new Date();
  return toDayString(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

type Props = {
  label: string;
  value: string; // '' or YYYY-MM-DD
  onChange: (day: string) => void;
  onBlur?: () => void;
  placeholder: string;
  error?: string;
  minimumDate?: string; // YYYY-MM-DD
};

export default function DateField({ label, value, onChange, onBlur, placeholder, error, minimumDate }: Props) {
  const [open, setOpen] = useState(false);

  const initial = value || (minimumDate && minimumDate > todayString() ? minimumDate : todayString());
  const min = minimumDate ? toUtcDate(minimumDate) : undefined;

  const select = (date: Date) => {
    onChange(toDayString(date));
    setOpen(false);
    onBlur?.();
  };

  const openPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: toUtcDate(initial),
        mode: 'date',
        timeZoneName: 'UTC',
        minimumDate: min,
        onValueChange: (_event, date) => select(date),
        onDismiss: () => onBlur?.(),
      });
    } else {
      setOpen((o) => !o);
    }
  };

  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>{label}</Text>
      <Pressable
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: value ? formatDate(value) : placeholder }}
        accessibilityState={{ expanded: open }}
        style={[fieldStyles.input, styles.row, open && fieldStyles.focused, !!error && fieldStyles.invalid]}
      >
        <Text style={[styles.value, !value && styles.placeholder]}>
          {value ? formatDate(value, { weekday: 'short' }) : placeholder}
        </Text>
        <Calendar color={color.ink2} size={layout.iconSize} strokeWidth={layout.iconStroke} />
      </Pressable>
      {open && Platform.OS === 'ios' ? (
        <DateTimePicker
          value={toUtcDate(initial)}
          mode="date"
          display="inline"
          timeZoneName="UTC"
          locale={currentLocaleTag()}
          minimumDate={min}
          accentColor={color.primary}
          themeVariant="light"
          onValueChange={(_event, date) => select(date)}
          onDismiss={() => setOpen(false)}
          style={styles.inline}
        />
      ) : null}
      {error ? <Text style={fieldStyles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  value: { ...type.body, color: color.ink, flex: 1 },
  placeholder: { color: color.inkMuted },
  inline: { marginTop: space.xs },
});
