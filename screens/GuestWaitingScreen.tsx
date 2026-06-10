import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { db, auth } from '../firebase.config';
import { ref, onValue, update } from 'firebase/database';
import { useRoomStore } from '../store/useRoomStore';
import { useThemeStore } from '../store/useThemeStore';

interface Props {
  onGoFullScreen: () => void;
  onBack: () => void;
}

export function GuestWaitingScreen({ onGoFullScreen, onBack }: Props) {
  const { currentRoom } = useRoomStore();
  const store = useThemeStore();
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const isFirstLoad = useRef(true); // 최초 로드 여부 체크

  useEffect(() => {
    if (!currentRoom?.roomId) return;

    const uid = auth.currentUser?.uid;
    if (uid) {
      update(ref(db, `rooms/${currentRoom.roomId}/guests/${uid}`), {
        joinedAt: Date.now(),
      });
    }

    const roomRef = ref(db, `rooms/${currentRoom.roomId}`);
    const unsubscribe = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;

      if (data.theme) store.loadTheme(data.theme);

      const live = data.isLive ?? false;
      setIsLive(live);

      if (isFirstLoad.current) {
        // 최초 로드 시에는 isLive가 true여도 전환하지 않음
        isFirstLoad.current = false;
        setLoading(false);
        return;
      }

      // 이후 변경에서만 isLive true → 전체화면 전환
      if (live) {
        onGoFullScreen();
      }
    });

    return () => {
      unsubscribe();
      if (uid) {
        update(ref(db, `rooms/${currentRoom.roomId}/guests`), {
          [uid]: null,
        });
      }
    };
  }, [currentRoom?.roomId]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backBtn}>← 홈</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>참가자 대기 화면</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.roomInfoCard}>
          <Text style={styles.roomTitle}>{currentRoom?.title}</Text>
          <Text style={styles.roomSub}>방 코드: {currentRoom?.roomId}</Text>
        </View>

        <View style={styles.waitingBox}>
          {loading ? (
            <>
              <ActivityIndicator color="#6366f1" size="large" />
              <Text style={styles.waitingText}>방 정보를 불러오는 중...</Text>
            </>
          ) : (
            <>
              <Text style={styles.waitingEmoji}>⏳</Text>
              <Text style={styles.waitingTitle}>방장의 신호를 기다리고 있어요</Text>
              <Text style={styles.waitingDesc}>
                방장이 응원을 시작하면{'\n'}자동으로 화면이 전환됩니다
              </Text>
            </>
          )}
        </View>

        {!loading && (
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>표시될 응원 문구</Text>
            <View style={[styles.previewBox, { backgroundColor: store.backgroundColor }]}>
              <Text style={[styles.previewText, {
                color: store.textColor,
                fontSize: Math.min(store.fontSize, 22),
              }]}>
                {store.text}
              </Text>
            </View>
          </View>
        )}

        <View style={[styles.statusBadge, isLive ? styles.statusLive : styles.statusWaiting]}>
          <Text style={[styles.statusText, isLive ? styles.statusTextLive : styles.statusTextWaiting]}>
            {isLive ? '● LIVE 진행 중' : '○ 대기 중'}
          </Text>
        </View>

        {/* isLive가 이미 켜져 있으면 수동으로 전체화면 진입 버튼 표시 */}
        {isLive && !loading && (
          <TouchableOpacity style={styles.enterBtn} onPress={onGoFullScreen}>
            <Text style={styles.enterBtnText}>📺 전체화면 입장하기</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8fa' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  backBtn: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#111' },
  content: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  roomInfoCard: { backgroundColor: '#6366f1', borderRadius: 16, padding: 20, marginBottom: 16 },
  roomTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 4 },
  roomSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  waitingBox: { backgroundColor: '#fff', borderRadius: 16, padding: 32, alignItems: 'center', marginBottom: 16, borderWidth: 0.5, borderColor: '#eee' },
  waitingEmoji: { fontSize: 48, marginBottom: 16 },
  waitingTitle: { fontSize: 18, fontWeight: '700', color: '#111', marginBottom: 8 },
  waitingDesc: { fontSize: 14, color: '#999', textAlign: 'center', lineHeight: 22 },
  waitingText: { fontSize: 14, color: '#999', marginTop: 16 },
  previewCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 0.5, borderColor: '#eee' },
  previewLabel: { fontSize: 12, color: '#999', fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 12 },
  previewBox: { borderRadius: 12, padding: 20, alignItems: 'center', justifyContent: 'center', minHeight: 80 },
  previewText: { textAlign: 'center', fontWeight: 'bold' },
  statusBadge: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginBottom: 12 },
  statusLive: { backgroundColor: '#fee2e2' },
  statusWaiting: { backgroundColor: '#f1f1f1' },
  statusText: { fontSize: 14, fontWeight: '700' },
  statusTextLive: { color: '#ef4444' },
  statusTextWaiting: { color: '#999' },
  enterBtn: { backgroundColor: '#6366f1', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  enterBtnText: { fontSize: 15, color: '#fff', fontWeight: '700' },
});
