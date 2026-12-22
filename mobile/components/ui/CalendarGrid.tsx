import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getCalendars } from 'expo-localization';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../../i18n/format';
import { color, focusRing, layout, radius, space, type } from '../../theme/tokens';
import { useFocusRing } from './useFocusRing';

type Props = {
  /** Chosen day, or '' when none. All days here are `YYYY-MM-DD`. */
  value: string;
  today: string;
  /** Month shown first. */
  initial: string;
  minimum?: string;
  onSelect: (day: string) => void;
};

const day = (year: number, month: number, date: number) => new Date(Date.UTC(year, month, date)).toISOString().slice(0, 10);

/** Month grid, computed in UTC like every trip date, so no time zone shifts a day. */
export default function CalendarGrid({ value, today, initial, minimum = '', onSelect }: Props) {
  const { t } = useTranslation();
  const [year, setYear] = useState(Number(initial.slice(0, 4)));
  const [month, setMonth] = useState(Number(initial.slice(5, 7)) - 1);

  const first = (getCalendars()[0]?.firstWeekday ?? 2) - 1; // expo: 1 = Sunday
  const blanks = (new Date(Date.UTC(year, month, 1)).getUTCDay() - first + 7) % 7;
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length }, (_, i) => day(year, month, i + 1)),
  ];
  while (cells.length % 7) cells.push(null);

  const move = (step: number) => {
    const next = new Date(Date.UTC(year, month + step, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth());
  };

  const monthName = formatDate(day(year, month, 1), { day: undefined, month: 'long' });
  // 4 January 1970 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) => (
    formatDate(day(1970, 0, 4 + first + i), { day: undefined, month: undefined, year: undefined, weekday: 'short' })
  ));

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Arrow label={t('calendar.previousMonth')} onPress={() => move(-1)} disabled={day(year, month, 1) <= minimum} icon={ChevronLeft} />
        <Text style={styles.month} accessibilityRole="header" accessibilityLiveRegion="polite">{monthName}</Text>
        <Arrow label={t('calendar.nextMonth')} onPress={() => move(1)} icon={ChevronRight} />
      </View>
      <View style={styles.week} aria-hidden importantForAccessibility="no-hide-descendants">
        {weekdays.map((name) => (
          <Text key={name} style={styles.weekday} numberOfLines={1} maxFontSizeMultiplier={1.2}>{name}</Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, row) => (
        <View key={row} style={styles.week}>
          {cells.slice(row * 7, row * 7 + 7).map((date, i) => (
            date
              ? (
                <Day
                  key={date}
                  date={date}
                  selected={date === value}
                  isToday={date === today}
                  disabled={date < minimum}
                  onPress={() => onSelect(date)}
                />
              )
              : <View key={`blank-${i}`} style={styles.day} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Arrow({ label, onPress, disabled = false, icon: Icon }: {
  label: string; onPress: () => void; disabled?: boolean; icon: typeof ChevronLeft;
}) {
  const { focused, focusProps } = useFocusRing();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      {...focusProps}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed, focused && focusRing]}
    >
      <Icon color={disabled ? color.border : color.ink} size={layout.iconSize} strokeWidth={layout.iconStroke} />
    </Pressable>
  );
}

function Day({ date, selected, isToday, disabled, onPress }: {
  date: string; selected: boolean; isToday: boolean; disabled: boolean; onPress: () => void;
}) {
  const { focused, focusProps } = useFocusRing();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      {...focusProps}
      accessibilityRole="button"
      accessibilityLabel={formatDate(date, { weekday: 'long', month: 'long' })}
      aria-selected={selected}
      aria-disabled={disabled}
      style={({ pressed }) => [
        styles.day,
        isToday && styles.today,
        pressed && styles.pressed,
        selected && styles.selected,
        focused && focusRing,
      ]}
    >
      <Text
        style={[styles.dayText, disabled && styles.dayDisabled, selected && styles.daySelected]}
        maxFontSizeMultiplier={1.4}
      >
        {Number(date.slice(8))}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: space.xs,
    padding: space.xs,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.controlBorder,
    borderRadius: radius.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { ...type.h3, color: color.ink, flex: 1, textAlign: 'center' },
  arrow: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  week: { flexDirection: 'row' },
  weekday: { ...type.caption, color: color.ink2, flex: 1, textAlign: 'center', paddingVertical: space.xxs },
  day: {
    flex: 1,
    height: layout.minTouchTarget,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: { borderColor: color.controlBorder },
  pressed: { backgroundColor: color.panel },
  selected: { backgroundColor: color.action, borderColor: color.action },
  dayText: { ...type.body, color: color.ink },
  // Out of range: struck through too, so it doesn't rely on colour alone.
  dayDisabled: { color: color.inkMuted, textDecorationLine: 'line-through' },
  daySelected: { ...type.bodyStrong, color: color.onAction },
});
