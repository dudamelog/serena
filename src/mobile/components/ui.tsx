import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, ChevronRight } from 'lucide-react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, gradients, radii, shadows } from '../theme';
import { Logo } from './SerenaLogo';

export { Logo } from './SerenaLogo';

export function AppHeader({ title, initials }: { title: string; initials: string }) {
  return (
    <SafeAreaView edges={['top']} style={styles.headerSafe}>
      <View style={styles.header}>
        <View style={styles.headerTitleWrap}>
          <View style={styles.brandMark}>
            <Logo size={28} variant="symbol" />
          </View>
          <Text numberOfLines={1} style={styles.headerTitle}>{title}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable accessibilityLabel="Notificações" style={({ pressed }) => [styles.iconButton, touchFeedback(pressed)]}>
            <Bell size={18} color={colors.primaryStrong} />
          </Pressable>
          <Pressable
            accessibilityLabel="Perfil"
            onPress={() => router.push('/perfil')}
            style={({ pressed }) => [styles.avatarButton, touchFeedback(pressed)]}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

export function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <Logo size={48} variant="wordmark" />
      <ActivityIndicator color={colors.primaryStrong} style={{ marginTop: 20 }} />
    </View>
  );
}

export function ScreenScroll({
  children,
  contentStyle,
}: {
  children: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.screenContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function GradientButton({
  label,
  onPress,
  disabled,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [touchFeedback(pressed, disabled), disabled && styles.disabled, style]}
    >
      <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientButton}>
        <Text style={styles.gradientButtonText}>{label}</Text>
        {icon}
      </LinearGradient>
    </Pressable>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction && (
        <Pressable accessibilityLabel={action} accessibilityRole="button" onPress={onAction} style={({ pressed }) => [styles.sectionAction, touchFeedback(pressed)]}>
          <Text style={styles.sectionActionText}>{action}</Text>
          <ChevronRight size={14} color={colors.primaryStrong} />
        </Pressable>
      )}
    </View>
  );
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" style={styles.segmented}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            accessibilityLabel={option.label}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.segment, selected && styles.segmentSelected, touchFeedback(pressed)]}
          >
            <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StatBox({
  value,
  label,
  color,
  icon,
  style,
}: {
  value: string | number;
  label: string;
  color: string;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.statBox, { backgroundColor: color }, style]}>
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: string; title: string; body?: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body && <Text style={styles.emptyBody}>{body}</Text>}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color = colors.primaryStrong,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { selected: Boolean(selected) } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected ? { backgroundColor: colors.primary } : undefined, onPress && touchFeedback(pressed)]}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : { color }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function MiniBars({ values, color = colors.primaryStrong }: { values: (number | null)[]; color?: string }) {
  const max = Math.max(5, ...values.map((value) => value ?? 0));
  return (
    <View style={styles.bars}>
      {values.map((value, index) => (
        <View key={`${index}-${value}`} style={styles.barSlot}>
          <View
            style={[
              styles.bar,
              {
                height: value ? `${Math.max(15, (value / max) * 100)}%` : 8,
                backgroundColor: value ? color : colors.surfaceMuted,
              },
            ]}
          />
        </View>
      ))}
    </View>
  );
}

export const commonText = StyleSheet.create({
  eyebrow: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 24,
    lineHeight: 30,
  },
  subtitle: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
  },
  cardTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  body: {
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.body,
    fontSize: 12,
  },
});

export function touchFeedback(pressed: boolean, disabled = false): ViewStyle | undefined {
  if (disabled) return undefined;
  return {
    opacity: pressed ? 0.96 : 1,
    transform: [{ scale: pressed ? 1.025 : 1 }],
  };
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenContent: {
    alignSelf: 'center',
    padding: 20,
    paddingBottom: 110,
    gap: 16,
    maxWidth: 430,
    width: '100%',
  },
  headerSafe: {
    backgroundColor: colors.glassStrong,
    borderBottomColor: colors.glassBorder,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: {
    alignItems: 'center',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    maxWidth: 430,
    minHeight: 62,
    paddingHorizontal: 18,
    width: '100%',
  },
  headerTitleWrap: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minWidth: 0,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.brandInk,
    borderRadius: 14,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  headerTitle: {
    color: colors.brandInk,
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  headerActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginLeft: 10,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: colors.glassStrong,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
    ...shadows.glass,
  },
  avatarButton: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 36,
    ...shadows.glass,
  },
  avatarText: {
    backgroundColor: 'transparent',
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 13,
    height: 36,
    lineHeight: 36,
    overflow: 'hidden',
    textAlign: 'center',
    width: 36,
  },
  loading: {
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    flex: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.glassStrong,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: 16,
    ...shadows.glass,
  },
  gradientButton: {
    alignItems: 'center',
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
    ...shadows.liquid,
  },
  gradientButtonText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.96,
    transform: [{ scale: 1.025 }],
  },
  sectionTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  sectionAction: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  sectionActionText: {
    color: colors.primaryStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  segmented: {
    backgroundColor: colors.glassStrong,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 4,
    padding: 4,
  },
  segment: {
    alignItems: 'center',
    borderRadius: radii.md,
    flex: 1,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 8,
  },
  segmentSelected: {
    backgroundColor: colors.primary,
    ...shadows.glass,
  },
  segmentText: {
    color: colors.muted,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  segmentTextSelected: {
    color: colors.onAccent,
  },
  statBox: {
    alignItems: 'center',
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    flex: 1,
    gap: 4,
    minHeight: 94,
    justifyContent: 'center',
    padding: 12,
  },
  statValue: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 22,
  },
  statLabel: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyIcon: {
    fontSize: 46,
  },
  emptyTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 18,
    marginTop: 10,
    textAlign: 'center',
  },
  emptyBody: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
    textAlign: 'center',
  },
  chip: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  chipTextSelected: {
    color: colors.onAccent,
  },
  bars: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 8,
    height: 120,
    justifyContent: 'space-between',
  },
  barSlot: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    borderRadius: radii.pill,
    minHeight: 8,
    width: '100%',
  },
});
