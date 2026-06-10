import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Clipboard,
} from 'react-native';
import { db, auth } from '../firebase.config';
import { ref, set } from 'firebase/database';
import { useRoomStore } from '../store/useRoomStore';

interface Props {
  roomType: 'personal' | 'group';
  onRoomCreated: (roomId: string) => void;
  onBack: () => void;
}

export function CreateRoomScreen({ roomType, onRoomCreated, onBack }: Props) {
  const { setCurrentRoom, setUserRole } = useRoomStore();
  const [title, setTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdRoomId, setCreatedRoomId] = useState('');
  const [copied, setCopied] = useState(false);

  const generateRoomId = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleCopyCode = () => {
    Clipboard.setString(createdRoomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('알림', '방 제목을 입력해주세요.');
      return;
    }
    setCreating(true);
    try {
      const roomId = generateRoomId();
      const hostId = auth.currentUser?.uid;

      if (!hostId) {
        Alert.alert('오류', '로그인 정보가 없습니다. 앱을 다시 시작해주세요.');
        return;
      }

      const roomData = {
        title: title.trim(),
        createdAt: Date.now(),
        hostId,
        isLive: false,
        type: roomType,
        theme: {
          backgroundColor: '#1a1a2e',
          backgroundType: 'solid',
          gradientColors: ['#1a1a2e', '#16213e'],
          text: '함께 응원해요! 🔥',
          textColor: '#ffffff',
          fontSize: 32,
          fontWeight: 'bold',
          isScrolling: false,
          textAlign: 'center',
        },
      };

      await set(ref(db, `rooms/${roomId}`), roomData);
      setCurrentRoom({ roomId, ...roomData });
      setUserRole('host');
      setCreatedRoomId(roomId);

    } catch (error) {
      Alert.alert('오류', '방 생성 중 문제가 발생했습니다.');
      console.error(error);
    } finally {
      setCreating(false);
    }
  };

  // 방 생성 완료 화면
  if (createdRoomId) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.successEmoji}>🎉</Text>
          <Text style={styles.successTitle}>방이 만들어졌어요!</Text>
          <Text style={styles.successSub}>{title}</Text>

          {roomType === 'group' && (
            <>
              <Text style={styles.codeLabel}>방 코드</Text>
              <View style={styles.codeBox}>
                <Text style={styles.codeText}>{createdRoomId}</Text>
              </View>
              <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
                <Text style={styles.copyBtnText}>
                  {copied ? '✅ 복사됐어요!' : '코드 복사하기'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.codeDesc}>
                참가자들에게 이 코드를 공유하세요{'\n'}
                홈 화면 → 방 코드로 참가 → 입력
              </Text>
            </>
          )}

          <TouchableOpacity
            style={styles.startBtn}
            onPress={() => onRoomCreated(createdRoomId)}
          >
            <Text style={styles.startBtnText}>
              {roomType === 'personal' ? '에디터로 이동' : '방장 에디터로 이동'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // 방 제목 입력 화면
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>← 돌아가기</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.typeBadge}>
          <Text style={styles.typeBadgeText}>
            {roomType === 'personal' ? '🙋 개인' : '👥 단체'}
          </Text>
        </View>

        <Text style={styles.title}>방 제목을 입력해주세요</Text>
        <Text style={styles.sub}>
          {roomType === 'personal'
            ? '나만의 응원 문구 방을 만들어요'
            : '참가자들에게 보여질 방 이름이에요'}
        </Text>

        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder={roomType === 'personal' ? '예) 나의 응원 문구' : '예) 2024 결승전 응원'}
          placeholderTextColor="#bbb"
          maxLength={20}
          autoFocus
        />
        <Text style={styles.inputCount}>{title.length}/20</Text>

        {roomType === 'group' && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              방이 생성되면 6자리 코드가 발급됩니다.{'\n'}
              참가자들에게 코드를 공유하면 같은 화면을 볼 수 있어요.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.createBtn, !title.trim() && styles.createBtnDisabled]}
          onPress={handleCreate}
          disabled={creating || !title.trim()}
        >
          {creating
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.createBtnText}>방 만들기</Text>
          }
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8fa' },
  backBtn: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 10 },
  backBtnText: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 12, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { backgroundColor: '#EEEDFE', alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginBottom: 16 },
  typeBadgeText: { fontSize: 13, fontWeight: '600', color: '#6366f1' },
  title: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 8, alignSelf: 'flex-start' },
  sub: { fontSize: 14, color: '#999', marginBottom: 28, alignSelf: 'flex-start' },
  input: { width: '100%', backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#6366f1', borderRadius: 14, padding: 16, fontSize: 18, color: '#111', fontWeight: '600' },
  inputCount: { fontSize: 12, color: '#bbb', textAlign: 'right', marginTop: 6, marginBottom: 24, alignSelf: 'flex-end' },
  infoBox: { width: '100%', backgroundColor: '#EEEDFE', borderRadius: 12, padding: 16, marginBottom: 24 },
  infoText: { fontSize: 13, color: '#6366f1', lineHeight: 20 },
  createBtn: { width: '100%', backgroundColor: '#6366f1', paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  createBtnDisabled: { backgroundColor: '#ccc' },
  createBtnText: { fontSize: 16, color: '#fff', fontWeight: '700' },

  // 방 생성 완료 화면
  successEmoji: { fontSize: 64, marginBottom: 16 },
  successTitle: { fontSize: 26, fontWeight: '800', color: '#111', marginBottom: 8 },
  successSub: { fontSize: 16, color: '#666', marginBottom: 32 },
  codeLabel: { fontSize: 13, color: '#999', fontWeight: '600', letterSpacing: 0.5, marginBottom: 12 },
  codeBox: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#6366f1', borderRadius: 16, paddingVertical: 20, paddingHorizontal: 40, marginBottom: 12 },
  codeText: { fontSize: 36, fontWeight: '800', color: '#6366f1', letterSpacing: 8 },
  copyBtn: { backgroundColor: '#EEEDFE', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 20, marginBottom: 16 },
  copyBtnText: { fontSize: 14, color: '#6366f1', fontWeight: '600' },
  codeDesc: { fontSize: 13, color: '#999', textAlign: 'center', lineHeight: 20, marginBottom: 40 },
  startBtn: { width: '100%', backgroundColor: '#6366f1', paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  startBtnText: { fontSize: 16, color: '#fff', fontWeight: '700' },
});
