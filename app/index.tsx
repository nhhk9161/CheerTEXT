import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { EditorScreen } from '../screens/EditorScreen';

export default function Index() {
  const [showFullScreen, setShowFullScreen] = useState(false);

  return (
    <>
      <StatusBar style={showFullScreen ? 'light' : 'dark'} hidden={showFullScreen} />

      {/* 에디터 모드 */}
      {!showFullScreen && (
        <SafeAreaView style={styles.safe}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🎨 테마 에디터</Text>
            <Text style={styles.headerSub}>배경 · 텍스트 · 색상 · 크기</Text>
          </View>
          <EditorScreen onGoFullScreen={() => setShowFullScreen(true)} />
        </SafeAreaView>
      )}

      {/* 전체화면 모드 */}
      {showFullScreen && (
        <EditorScreen
          fullScreen
          onBack={() => setShowFullScreen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#111' },
  headerSub: { fontSize: 12, color: '#999', marginTop: 2 },
});
