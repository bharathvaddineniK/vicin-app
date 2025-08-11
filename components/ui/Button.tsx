import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle, GestureResponderEvent } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  variant?: 'primary' | 'accent' | 'outline';
  accessibilityLabel?: string;
}

const COLORS = {
  primary: '#2E8B57', // Community Teal
  accent: '#FF7F50',  // Action Coral
  disabled: '#D3D3D3',
  text: '#FFFFFF',
  outline: '#2E8B57',
};

export const Button: React.FC<ButtonProps> = (props: ButtonProps) => {
  const {
    title,
    onPress,
    disabled = false,
    style,
    textStyle,
    variant = 'primary',
    accessibilityLabel,
  } = props;
  const backgroundColor =
    variant === 'primary' ? COLORS.primary :
    variant === 'accent' ? COLORS.accent :
    'transparent';
  const borderColor = variant === 'outline' ? COLORS.outline : 'transparent';
  const color = variant === 'outline' ? COLORS.outline : COLORS.text;

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor, borderColor, opacity: disabled ? 0.6 : 1 },
        variant === 'outline' && styles.outline,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel || title}
      accessibilityRole="button"
      activeOpacity={0.8}
    >
      <Text style={[styles.text, { color }, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    minWidth: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 2,
  },
  outline: {
    backgroundColor: 'transparent',
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});

export default Button;
