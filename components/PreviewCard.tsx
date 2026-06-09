import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeStore } from '../store/useThemeStore';

const { width } = Dimensions.get('window');

export function PreviewCard() {
  const { backgroundColor, backgroundType, gradientColors, text, textColor, fontSize, fontWeight } = useThemeStore();

  const textStyle = {
    color: textColor,
    fontSize,
    fontWeight,
    textAlign: 'center' as const,
    lineHeight: fontSize * 1.5,
  };

  if (backgroundType === 'gradient') {
    return (
      <LinearGradient colors={gradientColors} style={styles.card} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Text style={textStyle}>{text}</Text>
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor }]}>
      <Text style={textStyle}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: width - 48,
    height: 220,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
});
