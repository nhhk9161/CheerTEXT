import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Switch, Alert, ScrollView, Clipboard, Platform,
} from 'react-native';
import { db, auth } from '../firebase.config';
import { ref, onValue, update, remove } from 'firebase/database';
import { useRoomStore } from '../store/useRoomStore';
import { useThemeStore } from '../store/useThemeStore';
import { loadUid } from '../utils/storage';
import { getExpiryTime, getRemainingText, isExpired, EXPIRY_HOURS } from '../utils/roomExpiry';

interface Props {
  onGoFullScreen: () => void;
  onGoEditor: () => void;
  onBack: () => void;
}

export function HostWaitingScreen({ onGoFullScreen, onGoEditor, onBack }: Props) {
  const { currentRoom } = useRoomStore();
  const store = useThemeStore();
  const [isLive, setIsLive] = useState(false);
  const [guestCount, setGuestCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [expiryAt, setExpiryAt] = useState<number | null>(null);
  const [remainingText, setRemainingText] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [savedUid, setSavedUid] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const checkHost = async () => {
      const uid = await loadUid();
      setSavedUid(uid);
      setIsHost(currentRoom?.hostId === uid);
    };
    checkHost();
  }, [currentRoom?.hostId]);

  useEffect(() => {
    if (!currentRoom?.roomId) return;
    const roomRef = ref(db, `rooms/${currentRoom.roomId}`);
    const unsubscribe = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;
      setIsLive(data.isLive ?? false);
      const guests = data.guests ? Object.keys(data.guests).length : 0;
      setGuestCount(guests);
      if (data.expiryAt) setExpiryAt(data.expiryAt);
    });
    return () => unsubscribe();
  }, [currentRoom?.roomId]);

  useEffect(() => {
    if (!expiryAt) return;
    const tick = () => {
      setRemainingText(isExpired(expiryAt) ? '곧 삭제됩니다' : getRemainingText(expiryAt));
    };
    tick();
    timerRef.current = setInterval(tick, 60000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [expiryAt]);

  const handleToggleLive = async (value: boolean) => {
    if (!currentRoom?.roomId) return;
    try {
      const now = Date.now();
      const updates: any = { isLive: value };
      if (!value) {
        const expiry = getExpiryTime(now);
        updates.liveOffAt = now;
        updates.expiryAt = expiry;
        setExpiryAt(expiry);
      } else {
        updates.liveOffAt = null;
        updates.expiryAt = null;
        setExpiryAt(null);
      }
      await update(ref(db, `rooms/${currentRoom.roomId}`), updates);
      setIsLive(value);
      if (value) Alert.alert('응원 시작! 🔥', '참가자들의 화면에 문구가 표시됩니다.');
    } catch (error) {
      Alert.alert('오류', 'isLive 변경 중 문제가 발생했습니다.');
    }
  };

  // 웹/앱 분기 삭제 함수
  const handleDeleteRoom = async () => {
    if (Platform.OS === 'web') {
      // 웹: 브라우저 기본 confirm 사용
      const confirmed = window.confirm('방을 삭제하면 복구할 수 없어요. 정말 삭제할까요?');
      if (!confirmed) return;
      try {
        await remove(ref(db, `rooms/${currentRoom?.roomId}`));
        onBack();
      } catch (error: any) {
        window.alert(`삭제 실패: ${error?.message}`);
      }
    } else {
      // 앱: React Native Alert 사용
      Alert.alert(
        '방 삭제',
        '방을 삭제하면 복구할 수 없어요. 정말 삭제할까요?',
        [
          { text: '취소', style: 'cancel' },
          {
            text: '삭제',
            style: 'destructive',
            onPress: async () => {
              try {
                await remove(ref(db, `rooms/${currentRoom?.roomId}`));
                onBack();
              } catch (error: any) {
                Alert.alert('오류', `삭제 실패: ${error?.message}`);
              }
            }
          }
        ]
      );
    }
  };

  const handleCopyCode = () => {
    if (!currentRoom?.roomId) return;
    Clipboard.setString(currentRoom.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backBtn}>← 홈</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>방장 대기 화면</Text>
        <TouchableOpacity onPress={handleDeleteRoom}>
          <Text style={styles.deleteBtn}>삭제</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.roomInfoCard}>
        <Text style={styles.roomTitle}>{currentRoom?.title}</Text>
        <Text style={styles.roomType}>
          {currentRoom?.type === 'group' ? '👥 단체' : '🙋 개인'}
        </Text>
      </View>

      {currentRoom?.type === 'group' && (
        <View style={styles.card}>
          <Text style={styles.cardLabel}>방 코드</Text>
          <View style={styles.codeRow}>
            <Text style={styles.codeText}>{currentRoom?.roomId}</Text>
            <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
              <Text style={styles.copyBtnText}>{copied ? '✅ 복사됨' : '복사'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.codeDesc}>참가자들에게 이 코드를 공유하세요</Text>
        </View>
      )}

      {currentRoom?.type === 'group' && (
        <View style={styles.card}>
          <Text style={styles.cardLabel}>현재 참가자</Text>
          <Text style={styles.guestCount}>{guestCount}명 대기 중</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardLabel}>현재 응원 문구</Text>
        <View style={[styles.previewBox, { backgroundColor: store.backgroundColor }]}>
          <Text style={[styles.previewText, { color: store.textColor, fontSize: Math.min(store.fontSize, 24) }]}>
            {store.text}
          </Text>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={onGoEditor}>
          <Text style={styles.editBtnText}>✏️ 문구 수정하기</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.liveRow}>
          <View>
            <Text style={styles.liveTitle}>응원 화면 표시</Text>
            <Text style={styles.liveDesc}>
              {isLive ? '참가자 화면에 문구가 표시되고 있어요' : '토글을 켜면 참가자 화면에 문구가 표시돼요'}
            </Text>
          </View>
          <Switch value={isLive} onValueChange={handleToggleLive} trackColor={{ false: '#e0e0e0', true: '#6366f1' }} thumbColor="#fff" />
        </View>
        {isLive && (
          <View style={styles.liveBadge}>
            <Text style={styles.liveBadgeText}>● LIVE 진행 중</Text>
          </View>
        )}
        {!isLive && expiryAt && (
          <View style={styles.expiryBox}>
            <Text style={styles.expiryIcon}>⏱</Text>
            <View>
              <Text style={styles.expiryText}>{remainingText}</Text>
              <Text style={styles.expiryDesc}>라이브를 켜면 타이머가 초기화돼요</Text>
            </View>
          </View>
        )}
        {!isLive && !expiryAt && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>라이브를 끄면 {EXPIRY_HOURS}시간 후 방이 자동으로 삭제돼요</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[styles.fullscreenBtn, !isLive && styles.fullscreenBtnDisabled]}
        onPress={onGoFullScreen}
        disabled={!isLive}
      >
        <Text style={styles.fullscreenBtnText}>
          {isLive ? '📺 내 전체화면 보기' : '📺 전체화면 (Live 켜야 활성화)'}
        </Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8fa' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  backBtn: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#111' },
  deleteBtn: { fontSize: 14, color: '#ef4444', fontWeight: '600' },
  roomInfoCard: { backgroundColor: '#6366f1', margin: 16, borderRadius: 16, padding: 20 },
  roomTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 6 },
  roomType: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  card: { backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 20, borderWidth: 0.5, borderColor: '#eee' },
  cardLabel: { fontSize: 12, color: '#999', fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 12 },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  codeText: { fontSize: 28, fontWeight: '800', color: '#6366f1', letterSpacing: 6 },
  copyBtn: { backgroundColor: '#EEEDFE', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  copyBtnText: { fontSize: 13, color: '#6366f1', fontWeight: '600' },
  codeDesc: { fontSize: 12, color: '#999' },
  guestCount: { fontSize: 24, fontWeight: '800', color: '#111' },
  previewBox: { borderRadius: 12, padding: 20, alignItems: 'center', justifyContent: 'center', minHeight: 80, marginBottom: 12 },
  previewText: { textAlign: 'center', fontWeight: 'bold' },
  editBtn: { backgroundColor: '#f8f8fa', paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0' },
  editBtnText: { fontSize: 14, color: '#6366f1', fontWeight: '600' },
  liveRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  liveTitle: { fontSize: 16, fontWeight: '700', color: '#111', marginBottom: 4 },
  liveDesc: { fontSize: 12, color: '#999', maxWidth: 220 },
  liveBadge: { backgroundColor: '#fee2e2', paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  liveBadgeText: { fontSize: 13, fontWeight: '700', color: '#ef4444' },
  expiryBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF8E1', borderRadius: 10, padding: 12 },
  expiryIcon: { fontSize: 20 },
  expiryText: { fontSize: 13, fontWeight: '700', color: '#854F0B', marginBottom: 2 },
  expiryDesc: { fontSize: 11, color: '#BA7517' },
  infoBox: { backgroundColor: '#f8f8fa', borderRadius: 10, padding: 12 },
  infoText: { fontSize: 12, color: '#999', lineHeight: 18 },
  fullscreenBtn: { marginHorizontal: 16, paddingVertical: 16, borderRadius: 14, backgroundColor: '#6366f1', alignItems: 'center' },
  fullscreenBtnDisabled: { backgroundColor: '#ccc' },
  fullscreenBtnText: { fontSize: 15, color: '#fff', fontWeight: '700' },
});
