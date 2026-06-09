import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, Switch, Animated, Dimensions,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
import * as ScreenOrientation from 'expo-screen-orientation';
import { PreviewCard } from '../components/PreviewCard';
import { useThemeStore } from '../store/useThemeStore';

const COLOR_PALETTE = [
  '#1a1a2e','#16213e','#0f3460','#533483',
  '#e94560','#ff6b6b','#ffd93d','#6bcb77',
  '#4d96ff','#ffffff','#f8f8f8','#2d2d2d',
];
const FONT_SIZES = [14, 18, 22, 26, 32, 40, 48];

interface Props {
  onGoFullScreen?: () => void;
  onBack?: () => void;
  fullScreen?: boolean;
}

// ── 전체화면 컴포넌트 (별도 분리) ──────────────────
function FullScreenView({ onBack }: { onBack?: () => void }) {
  const store = useThemeStore();
  const translateX = useRef(new Animated.Value(0)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  // 가로 전환
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    };
  }, []);

  // 애니메이션 — 컴포넌트 마운트 후 바로 실행
  useEffect(() => {
    if (!store.isScrolling) {
      if (animRef.current) animRef.current.stop();
      translateX.setValue(0);
      return;
    }

    const screenW = Dimensions.get('window').width;

    const runLoop = () => {
      translateX.setValue(screenW + 100);          // 화면 오른쪽 밖에서 시작
      const anim = Animated.timing(translateX, {
        toValue: -(screenW * 2),                   // 화면 왼쪽 밖으로 완전히 나감
        duration: 8000,
        useNativeDriver: true,
      });
      animRef.current = anim;
      anim.start(({ finished }) => {
        if (finished) runLoop();                   // 끝나면 다시 반복
      });
    };

    runLoop();

    return () => {
      if (animRef.current) animRef.current.stop();
    };
  }, [store.isScrolling]);

  const textStyle = {
    color: store.textColor,
    fontSize: store.fontSize,
    fontWeight: store.fontWeight,
    lineHeight: store.fontSize * 1.5,
    textAlign: store.isScrolling ? 'left' as const : store.textAlign as any,
  };

  const inner = (
    <>
      {/* 텍스트 영역 */}
      <View style={fs.textWrapper}>
        {store.isScrolling ? (
          <Animated.Text
            numberOfLines={1}
            style={[textStyle, { transform: [{ translateX }] }]}
          >
            {store.text}
          </Animated.Text>
        ) : (
          <Text style={[textStyle, { width: '100%' }]}>{store.text}</Text>
        )}
      </View>

      {/* 돌아가기 버튼 */}
      <TouchableOpacity style={fs.backBtn} onPress={onBack}>
        <Text style={fs.backBtnText}>← 에디터로 돌아가기</Text>
      </TouchableOpacity>
    </>
  );

  if (store.backgroundType === 'gradient') {
    return (
      <LinearGradient colors={store.gradientColors} style={fs.container} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        {inner}
      </LinearGradient>
    );
  }
  return (
    <View style={[fs.container, { backgroundColor: store.backgroundColor }]}>
      {inner}
    </View>
  );
}

const fs = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrapper: {
    width: '100%',
    paddingHorizontal: 32,
    overflow: 'hidden',           // 이게 핵심 — 영역 밖 텍스트 잘라냄
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    position: 'absolute',
    bottom: 30,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  backBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});

// ── 에디터 컴포넌트 ────────────────────────────────
export function EditorScreen({ onGoFullScreen, onBack, fullScreen }: Props) {
  const store = useThemeStore();
  const [activeSection, setActiveSection] = useState<'bg' | 'text'>('bg');

  if (fullScreen) {
    return <FullScreenView onBack={onBack} />;
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 미리보기 */}
      <View style={styles.previewSection}>
        <Text style={styles.sectionLabel}>미리보기</Text>
        <PreviewCard />
      </View>

      {/* 전체화면 버튼 */}
      <TouchableOpacity style={styles.fullscreenBtn} onPress={onGoFullScreen}>
        <Text style={styles.fullscreenBtnText}>📺 전체화면으로 보기</Text>
      </TouchableOpacity>

      {/* 탭 */}
      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tab, activeSection === 'bg' && styles.tabActive]} onPress={() => setActiveSection('bg')}>
          <Text style={[styles.tabText, activeSection === 'bg' && styles.tabTextActive]}>배경 설정</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeSection === 'text' && styles.tabActive]} onPress={() => setActiveSection('text')}>
          <Text style={[styles.tabText, activeSection === 'text' && styles.tabTextActive]}>텍스트 설정</Text>
        </TouchableOpacity>
      </View>

      {/* 배경 설정 */}
      {activeSection === 'bg' && (
        <View style={styles.panel}>
          <Text style={styles.label}>배경 타입</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity style={[styles.toggleBtn, store.backgroundType === 'solid' && styles.toggleBtnActive]} onPress={() => store.setBackgroundType('solid')}>
              <Text style={store.backgroundType === 'solid' ? styles.toggleTextActive : styles.toggleText}>단색</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.toggleBtn, store.backgroundType === 'gradient' && styles.toggleBtnActive]} onPress={() => store.setBackgroundType('gradient')}>
              <Text style={store.backgroundType === 'gradient' ? styles.toggleTextActive : styles.toggleText}>그라디언트</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.label}>배경 색상</Text>
          <View style={styles.colorGrid}>
            {COLOR_PALETTE.map((color) => (
              <TouchableOpacity key={color} style={[styles.colorSwatch, { backgroundColor: color }, store.backgroundColor === color && styles.colorSwatchSelected]} onPress={() => store.setBackgroundColor(color)} />
            ))}
          </View>
          {store.backgroundType === 'gradient' && (
            <>
              <Text style={styles.label}>그라디언트 끝 색상</Text>
              <View style={styles.colorGrid}>
                {COLOR_PALETTE.map((color) => (
                  <TouchableOpacity key={color} style={[styles.colorSwatch, { backgroundColor: color }, store.gradientColors[1] === color && styles.colorSwatchSelected]} onPress={() => store.setGradientColors([store.gradientColors[0], color])} />
                ))}
              </View>
            </>
          )}
        </View>
      )}

      {/* 텍스트 설정 */}
      {activeSection === 'text' && (
        <View style={styles.panel}>
          <Text style={styles.label}>텍스트 내용</Text>
          <TextInput
            style={styles.textInput}
            value={store.text}
            onChangeText={store.setText}
            multiline
            numberOfLines={3}
            placeholder="텍스트를 입력하세요"
            placeholderTextColor="#999"
          />

          <Text style={styles.label}>텍스트 색상</Text>
          <View style={styles.colorGrid}>
            {COLOR_PALETTE.map((color) => (
              <TouchableOpacity key={color} style={[styles.colorSwatch, { backgroundColor: color }, store.textColor === color && styles.colorSwatchSelected]} onPress={() => store.setTextColor(color)} />
            ))}
          </View>

          <Text style={styles.label}>텍스트 크기: {store.fontSize}px</Text>
          <Slider style={styles.slider} minimumValue={12} maximumValue={56} step={2} value={store.fontSize} onValueChange={store.setFontSize} minimumTrackTintColor="#6366f1" maximumTrackTintColor="#e2e8f0" thumbTintColor="#6366f1" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.sizeRow}>
              {FONT_SIZES.map((size) => (
                <TouchableOpacity key={size} style={[styles.sizeBtn, store.fontSize === size && styles.sizeBtnActive]} onPress={() => store.setFontSize(size)}>
                  <Text style={store.fontSize === size ? styles.sizeBtnTextActive : styles.sizeBtnText}>{size}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.label}>텍스트 굵기</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity style={[styles.toggleBtn, store.fontWeight === 'normal' && styles.toggleBtnActive]} onPress={() => store.setFontWeight('normal')}>
              <Text style={store.fontWeight === 'normal' ? styles.toggleTextActive : styles.toggleText}>보통</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.toggleBtn, store.fontWeight === 'bold' && styles.toggleBtnActive]} onPress={() => store.setFontWeight('bold')}>
              <Text style={[store.fontWeight === 'bold' ? styles.toggleTextActive : styles.toggleText, { fontWeight: 'bold' }]}>굵게</Text>
            </TouchableOpacity>
          </View>

          {/* 텍스트 정렬 */}
          <Text style={styles.label}>텍스트 정렬</Text>
          <View style={styles.toggleRow}>
            {(['left', 'center', 'right'] as const).map((align) => (
              <TouchableOpacity
                key={align}
                style={[styles.toggleBtn, store.textAlign === align && styles.toggleBtnActive]}
                onPress={() => store.setTextAlign(align)}
              >
                <Text style={store.textAlign === align ? styles.toggleTextActive : styles.toggleText}>
                  {align === 'left' ? '◀ 왼쪽' : align === 'center' ? '가운데' : '오른쪽 ▶'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 글자 흐르기 */}
          <View style={styles.switchRow}>
            <View>
              <Text style={styles.label}>글자 흐르기</Text>
              <Text style={styles.switchDesc}>전체화면에서 우 → 좌 무한 반복</Text>
            </View>
            <Switch
              value={store.isScrolling}
              onValueChange={store.setIsScrolling}
              trackColor={{ false: '#e0e0e0', true: '#6366f1' }}
              thumbColor="#fff"
            />
          </View>
        </View>
      )}

      <View style={styles.bottomRow}>
        <TouchableOpacity style={styles.resetBtn} onPress={store.resetTheme}>
          <Text style={styles.resetBtnText}>초기화</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8fa' },
  previewSection: { alignItems: 'center', paddingVertical: 24, backgroundColor: '#fff' },
  sectionLabel: { fontSize: 12, color: '#999', letterSpacing: 1, marginBottom: 16, textTransform: 'uppercase' },
  fullscreenBtn: { margin: 16, marginBottom: 0, paddingVertical: 14, borderRadius: 14, backgroundColor: '#6366f1', alignItems: 'center' },
  fullscreenBtnText: { fontSize: 15, color: '#fff', fontWeight: '700' },
  tabRow: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#f0f0f0', marginTop: 12 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#6366f1' },
  tabText: { fontSize: 14, color: '#999' },
  tabTextActive: { color: '#6366f1', fontWeight: '600' },
  panel: { backgroundColor: '#fff', margin: 12, borderRadius: 16, padding: 20 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 8 },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  colorSwatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 0.5, borderColor: '#e0e0e0' },
  colorSwatchSelected: { borderWidth: 3, borderColor: '#6366f1', transform: [{ scale: 1.15 }] },
  toggleRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  toggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#e0e0e0', alignItems: 'center' },
  toggleBtnActive: { backgroundColor: '#6366f1', borderColor: '#6366f1' },
  toggleText: { fontSize: 14, color: '#666' },
  toggleTextActive: { fontSize: 14, color: '#fff', fontWeight: '600' },
  textInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, padding: 12, fontSize: 14, color: '#333', minHeight: 80, textAlignVertical: 'top', marginBottom: 8 },
  slider: { width: '100%', height: 40 },
  sizeRow: { flexDirection: 'row', gap: 8, paddingVertical: 8 },
  sizeBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0' },
  sizeBtnActive: { backgroundColor: '#6366f1', borderColor: '#6366f1' },
  sizeBtnText: { fontSize: 13, color: '#666' },
  sizeBtnTextActive: { fontSize: 13, color: '#fff', fontWeight: '600' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0', marginTop: 8 },
  switchDesc: { fontSize: 11, color: '#999', marginTop: 2 },
  bottomRow: { padding: 16, paddingBottom: 40 },
  resetBtn: { paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: '#e0e0e0', alignItems: 'center', backgroundColor: '#fff' },
  resetBtnText: { fontSize: 15, color: '#666' },
});
