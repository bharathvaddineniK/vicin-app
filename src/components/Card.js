import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';

const Card = ({
  children,
  onPress,
  style,
  shadow = true,
  padding = 'medium',
  borderRadius = 'medium',
  backgroundColor = '#FFFFFF',
  borderColor = '#E5E7EB',
  borderWidth = 1,
  ...props
}) => {
  const paddingStyles = {
    none: { padding: 0 },
    small: { padding: 8 },
    medium: { padding: 16 },
    large: { padding: 24 },
  };

  const radiusStyles = {
    none: { borderRadius: 0 },
    small: { borderRadius: 4 },
    medium: { borderRadius: 8 },
    large: { borderRadius: 12 },
    xl: { borderRadius: 16 },
  };

  const cardStyle = [
    styles.card,
    paddingStyles[padding],
    radiusStyles[borderRadius],
    shadow && styles.shadow,
    {
      backgroundColor,
      borderColor,
      borderWidth,
    },
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        style={cardStyle}
        onPress={onPress}
        activeOpacity={0.9}
        {...props}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={cardStyle} {...props}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  shadow: {
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});

export default Card;
