import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'lucide-react-native';
import CalendarGrid from './CalendarGrid';
import { fieldStyles } from './TextField';
import { useFocusRing } from './useFocusRing';
import { formatDate } from '../../i18n/format';
import { color, layout, space, type } from '../../theme/tokens';

/**
 * Calendar-date field. The value is a plain `YYYY-MM-DD` string; the calendar runs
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
  const { focused, focusProps } = useFocusRing();

  const initial = value || (minimumDate && minimumDate > todayString() ? minimumDate : todayString());

  const select = (day: string) => {
    onChange(day);
    setOpen(false);
    onBlur?.();
  };

  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>{label}</Text>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ? formatDate(value) : placeholder}`}
        aria-expanded={open}
        {...focusProps}
        style={[fieldStyles.input, styles.row, (open || focused) && fieldStyles.focused, !!error && fieldStyles.invalid]}
      >
        <Text style={[styles.value, !value && styles.placeholder]}>
          {value ? formatDate(value, { weekday: 'short' }) : placeholder}
        </Text>
        <Calendar color={color.ink} size={layout.iconSize} strokeWidth={layout.iconStroke} />
      </Pressable>
      {open ? (
        <CalendarGrid value={value} today={todayString()} initial={initial} minimum={minimumDate} onSelect={select} />
      ) : null}
      {error ? <Text style={fieldStyles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  value: { ...type.body, color: color.ink, flex: 1 },
  placeholder: { color: color.inkMuted },
});
