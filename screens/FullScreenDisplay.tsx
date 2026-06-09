import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Dimensions, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeStore } from '../store/useThemeStore';

const { width, height } = Dimensions.get('window');

interface Props {
  onBack: () => void;
}

export function FullScreenDisplay({ onBack }: Props) {
  const {
    backgroundColor, backgroundType, gradientColors,
    text, textColor, fontSize, fontWeight, isScrolling,
  } = useThemeStore();

  // 텍스트 이동 애니메이션
  const translateX = useRef(new Animated.Value(width)).current;

  useEffect(() => {
    if (isScrolling) {
      const animate = () => {
        translateX.setValue(width);
        Animated.timing(translateX, {
          toValue: -width * 1.5,
          duration: 6000,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished) animate();
        });
      };
      animate();
    } else {
      translateX.setValue(0);
    }
  }, [isScrolling]);

  const textStyle = {
    color: textColor,
    fontSize,
    fontWeight,
    textAlign: isScrolling ? 'left' as const : 'center' as const,
    lineHeight: fontSize * 1.5,
  };

  const content = (
    <>
      <StatusBar hidden />
      {/* 텍스트 */}
      {isScrolling ? (
        <Animated.Text style={[textStyle, { transform: [{ translateX }] }]}>
          {text}
        </Animated.Text>
      ) : (
        <Text style={textStyle}>{text}</Text>
      )}

      {/* 돌아가기 버튼 */}
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>← 에디터로 돌아가기</Text>
      </TouchableOpacity>
    </>
  );

  if (backgroundType === 'gradient') {
    return (
      <LinearGradient colors={gradientColors} style={styles.container} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        {content}
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width,
    height,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  backBtn: {
    position: 'absolute',
    bottom: 60,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  backBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});
