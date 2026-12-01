import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface AnimatedButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
}

export function AnimatedButton({ label, onPress, disabled = false, style, accessibilityHint }: AnimatedButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => { scale.value = withSpring(0.97, { damping: 14, stiffness: 260 }); }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 12, stiffness: 220 }); }}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled, style, animatedStyle]}
    >
      <Text style={styles.label}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 18, paddingVertical: 13, borderRadius: 14, backgroundColor: '#1B5E20', alignItems: 'center', justifyContent: 'center' },
  disabled: { backgroundColor: '#AAB8AA' },
  label: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
