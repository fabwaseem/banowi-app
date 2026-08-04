import { forwardRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { useTheme } from '@/theme/ThemeProvider';
import { fontFor } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  /** Rendered before the label — an icon, usually. */
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Haptic feedback on press. Off for low-stakes buttons to avoid buzz fatigue. */
  haptic?: false | 'light' | 'medium' | 'success';
  style?: ViewStyle;
};

const SIZES: Record<Size, { height: number; paddingHorizontal: number; fontSize: number }> = {
  sm: { height: 36, paddingHorizontal: 14, fontSize: 14 },
  md: { height: 48, paddingHorizontal: 20, fontSize: 15 },
  lg: { height: 56, paddingHorizontal: 24, fontSize: 16 },
};

export const Button = forwardRef<View, ButtonProps>(function Button(
  {
    label,
    variant = 'primary',
    size = 'md',
    loading = false,
    fullWidth = false,
    leading,
    trailing,
    haptic = 'light',
    disabled,
    onPress,
    style,
    ...rest
  },
  ref,
) {
  const theme = useTheme();
  const pressed = useSharedValue(0);
  const dims = SIZES[size];
  const isDisabled = disabled || loading;

  const palette = {
    primary: { bg: theme.colors.primary, fg: theme.colors.onPrimary, border: 'transparent' },
    accent: { bg: theme.colors.accent, fg: theme.colors.onAccent, border: 'transparent' },
    secondary: {
      bg: theme.colors.surfaceElevated,
      fg: theme.colors.textPrimary,
      border: theme.colors.borderStrong,
    },
    ghost: { bg: 'transparent', fg: theme.colors.primary, border: 'transparent' },
    danger: { bg: theme.colors.danger, fg: '#FFFFFF', border: 'transparent' },
  }[variant];

  // Scale rather than opacity: opacity on a coloured button reads as "disabled",
  // scale reads as "pressed".
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(1 - pressed.value * 0.03, theme.motion.spring) }],
    opacity: withTiming(pressed.value ? 0.92 : 1, { duration: theme.motion.instant }),
  }));

  return (
    <AnimatedPressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      onPress={(e) => {
        if (haptic === 'success') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (haptic) {
          void Haptics.impactAsync(
            haptic === 'medium'
              ? Haptics.ImpactFeedbackStyle.Medium
              : Haptics.ImpactFeedbackStyle.Light,
          );
        }
        onPress?.(e);
      }}
      style={[
        styles.base,
        animatedStyle,
        {
          height: dims.height,
          paddingHorizontal: dims.paddingHorizontal,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth * 2 : 0,
          borderRadius: theme.radius.md,
          opacity: isDisabled && !loading ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        variant !== 'ghost' && variant !== 'secondary' ? theme.elevation(1) : null,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} size="small" />
      ) : (
        <>
          {leading}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                color: palette.fg,
                fontSize: dims.fontSize,
                // CTA labels are UI copy, so they stay in the body face.
                fontFamily: fontFor('body', '600'),
                fontWeight: 'normal',
                marginLeft: leading ? theme.space.sm : 0,
                marginRight: trailing ? theme.space.sm : 0,
              },
            ]}
          >
            {label}
          </Text>
          {trailing}
        </>
      )}
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
    letterSpacing: -0.1,
    textAlign: 'center',
  },
});
