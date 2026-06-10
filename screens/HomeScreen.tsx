import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert,
  TextInput, Modal, Platform,
} from 'react-native';
import { db, auth } from '../firebase.config';
import { ref, onValue, get, remove } from 'firebase/database';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { useRoomStore, Room } from '../store/useRoomStore';
import { saveUid, loadUid } from '../utils/storage';
import { isExpired } from '../utils/roomExpiry';

interface Props {
  onCreateRoom: () => void;
  onEnterRoom: (roomId: string, role: 'host' | 'guest') => void;
}

export function HomeScreen({ onCreateRoom, onEnterRoom }: Props) {
  const { setUserId, setCurrentRoom, setUserRole } = useRoomStore();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinModalVisible, setJoinModalVisible] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [myUid, setMyUid] = useState<string | null>(null);

  // 방 클릭 시 코드 확인 모달용 상태
  const [pendingRoom, setPendingRoom] = useState<Room | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [codeModalVisible, setCodeModalVisible] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (Platform.OS === 'web') {
          const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (user) {
              await saveUid(user.uid);
              setUserId(user.uid);
              setMyUid(user.uid);
            } else {
              const credential = await signInAnonymously(auth);
              await saveUid(credential.user.uid);
              setUserId(credential.user.uid);
              setMyUid(credential.user.uid);
            }
            setAuthReady(true);
            unsubscribeAuth();
          });
        } else {
          let savedUid = await loadUid();
          if (!savedUid) {
            const credential = await signInAnonymously(auth);
            savedUid = credential.user.uid;
            await saveUid(savedUid);
          } else {
            await signInAnonymously(auth);
          }
          setUserId(savedUid);
          setMyUid(savedUid);
          setAuthReady(true);
        }
      } catch (error) {
        console.error('Auth 초기화 오류:', error);
        setAuthReady(true);
        setLoading(false);
      }
    };
    initAuth();
  }, []);

  useEffect(() => {
    if (!authReady || !myUid) return;
    const roomsRef = ref(db, 'rooms');
    const unsubscribe = onValue(roomsRef, async (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const roomList = Object.entries(data).map(([id, val]: any) => ({
          roomId: id,
          ...val,
        })) as Room[];

        for (const room of roomList) {
          if (room.expiryAt && isExpired(room.expiryAt)) {
            try { await remove(ref(db, `rooms/${room.roomId}`)); } catch (e) {}
          }
        }

        const validRooms = roomList.filter((r) => !r.expiryAt || !isExpired(r.expiryAt));

        // 개인 방은 본인 것만, 단체 방은 전체 표시
        const filteredRooms = validRooms.filter((r) => {
          if (r.type === 'personal') return r.hostId === myUid;
          return true;
        });

        filteredRooms.sort((a, b) => b.createdAt - a.createdAt);
        setRooms(filteredRooms);
      } else {
        setRooms([]);
      }
      setLoading(false);
    }, (error) => {
      console.error('방 목록 오류:', error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [authReady, myUid]);

  // 방 목록에서 방 클릭 처리
  const handleRoomPress = (room: Room) => {
    const isHost = room.hostId === myUid;

    if (isHost) {
      // 방장은 바로 입장
      setCurrentRoom(room);
      setUserRole('host');
      onEnterRoom(room.roomId, 'host');
    } else if (room.type === 'group') {
      // 단체 방 참가자는 코드 입력 모달
      setPendingRoom(room);
      setCodeInput('');
      setCodeError('');
      setCodeModalVisible(true);
    }
  };

  // 코드 확인 후 입장
  const handleCodeConfirm = () => {
    if (!pendingRoom) return;
    if (codeInput.trim().toUpperCase() === pendingRoom.roomId.toUpperCase()) {
      setCurrentRoom(pendingRoom);
      setUserRole('guest');
      setCodeModalVisible(false);
      onEnterRoom(pendingRoom.roomId, 'guest');
    } else {
      setCodeError('방 코드가 일치하지 않아요. 다시 확인해주세요.');
    }
  };

  // "방 코드로 참가" 버튼 처리
  const handleJoinRoom = async () => {
    if (!roomCode.trim()) {
      Alert.alert('알림', '방 코드를 입력해주세요.');
      return;
    }
    setJoining(true);
    try {
      const snapshot = await get(ref(db, `rooms/${roomCode.trim()}`));
      if (!snapshot.exists()) {
        Alert.alert('오류', '존재하지 않는 방입니다.');
        return;
      }
      const roomData = snapshot.val();
      const room: Room = { roomId: roomCode.trim(), ...roomData };
      setCurrentRoom(room);
      const isHost = roomData.hostId === myUid;
      setUserRole(isHost ? 'host' : 'guest');
      setJoinModalVisible(false);
      setRoomCode('');
      onEnterRoom(roomCode.trim(), isHost ? 'host' : 'guest');
    } catch (error) {
      Alert.alert('오류', '방 참가 중 문제가 발생했습니다.');
    } finally {
      setJoining(false);
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>응원문구 만들기 📣</Text>
        <Text style={styles.headerSub}>나만의 응원 문구를 만들고 함께 외쳐요</Text>
      </View>

      <View style={styles.btnArea}>
        <TouchableOpacity style={styles.createBtn} onPress={onCreateRoom}>
          <Text style={styles.createBtnText}>＋ 방 만들기</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.joinBtn} onPress={() => setJoinModalVisible(true)}>
          <Text style={styles.joinBtnText}>방 코드로 참가</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.listTitle}>만들어진 방</Text>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color="#6366f1" />
          <Text style={styles.loadingText}>불러오는 중...</Text>
        </View>
      ) : rooms.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyText}>아직 만들어진 방이 없어요</Text>
          <Text style={styles.emptySubText}>방을 만들어 응원을 시작해보세요!</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {rooms.map((room) => (
            <TouchableOpacity
              key={room.roomId}
              style={styles.roomCard}
              onPress={() => handleRoomPress(room)}
            >
              <View style={styles.roomInfo}>
                <View style={styles.roomTitleRow}>
                  <Text style={styles.roomTitle}>{room.title}</Text>
                  <View style={[styles.typeBadge, room.type === 'group' ? styles.typeBadgeGroup : styles.typeBadgePersonal]}>
                    <Text style={styles.typeBadgeText}>{room.type === 'group' ? '단체' : '개인'}</Text>
                  </View>
                  {room.hostId === myUid && (
                    <View style={styles.myBadge}>
                      <Text style={styles.myBadgeText}>내 방</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.roomDate}>{formatDate(room.createdAt)}</Text>
              </View>
              {room.isLive && (
                <View style={styles.liveBadge}>
                  <Text style={styles.liveBadgeText}>● LIVE</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* 방 코드로 참가 모달 */}
      <Modal visible={joinModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>방 코드 입력</Text>
            <Text style={styles.modalSub}>방장에게 받은 코드를 입력하세요</Text>
            <TextInput
              style={styles.modalInput}
              value={roomCode}
              onChangeText={setRoomCode}
              placeholder="방 코드 입력"
              placeholderTextColor="#999"
              autoCapitalize="characters"
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => { setJoinModalVisible(false); setRoomCode(''); }}>
                <Text style={styles.modalCancelBtnText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleJoinRoom} disabled={joining}>
                {joining ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalConfirmBtnText}>입장</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 단체 방 클릭 시 코드 확인 모달 */}
      <Modal visible={codeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{pendingRoom?.title}</Text>
            <Text style={styles.modalSub}>방 코드를 입력해서 입장해주세요</Text>
            <TextInput
              style={[styles.modalInput, codeError ? styles.modalInputError : null]}
              value={codeInput}
              onChangeText={(t) => { setCodeInput(t); setCodeError(''); }}
              placeholder="방 코드 입력"
              placeholderTextColor="#999"
              autoCapitalize="characters"
              autoFocus
            />
            {codeError ? (
              <Text style={styles.codeErrorText}>{codeError}</Text>
            ) : null}
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => { setCodeModalVisible(false); setPendingRoom(null); }}
              >
                <Text style={styles.modalCancelBtnText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleCodeConfirm}>
                <Text style={styles.modalConfirmBtnText}>입장</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8fa' },
  header: { backgroundColor: '#6366f1', paddingTop: 60, paddingBottom: 32, paddingHorizontal: 24 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 6 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  btnArea: { flexDirection: 'row', gap: 12, padding: 20 },
  createBtn: { flex: 2, backgroundColor: '#6366f1', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  createBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  joinBtn: { flex: 1, backgroundColor: '#fff', paddingVertical: 14, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0' },
  joinBtnText: { color: '#6366f1', fontSize: 15, fontWeight: '600' },
  listTitle: { fontSize: 13, fontWeight: '600', color: '#999', marginHorizontal: 20, marginBottom: 10, letterSpacing: 0.5, textTransform: 'uppercase' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  loadingText: { fontSize: 13, color: '#999', marginTop: 12 },
  emptyText: { fontSize: 16, color: '#666', fontWeight: '600' },
  emptySubText: { fontSize: 13, color: '#999', marginTop: 8 },
  roomCard: { backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 10, borderRadius: 14, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 0.5, borderColor: '#eee' },
  roomInfo: { flex: 1 },
  roomTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' },
  roomTitle: { fontSize: 16, fontWeight: '700', color: '#111' },
  roomDate: { fontSize: 12, color: '#999' },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  typeBadgeGroup: { backgroundColor: '#EEEDFE' },
  typeBadgePersonal: { backgroundColor: '#E1F5EE' },
  typeBadgeText: { fontSize: 11, fontWeight: '600', color: '#6366f1' },
  myBadge: { backgroundColor: '#E1F5EE', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  myBadgeText: { fontSize: 11, fontWeight: '600', color: '#0F6E56' },
  liveBadge: { backgroundColor: '#fee2e2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  liveBadgeText: { fontSize: 12, fontWeight: '700', color: '#ef4444' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { backgroundColor: '#fff', borderRadius: 20, padding: 28, width: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#111', marginBottom: 6 },
  modalSub: { fontSize: 13, color: '#999', marginBottom: 20 },
  modalInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, padding: 14, fontSize: 16, color: '#333', marginBottom: 8 },
  modalInputError: { borderColor: '#ef4444' },
  codeErrorText: { fontSize: 12, color: '#ef4444', marginBottom: 12 },
  modalBtnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  modalCancelBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, borderWidth: 1, borderColor: '#e0e0e0', alignItems: 'center' },
  modalCancelBtnText: { fontSize: 15, color: '#666' },
  modalConfirmBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, backgroundColor: '#6366f1', alignItems: 'center' },
  modalConfirmBtnText: { fontSize: 15, color: '#fff', fontWeight: '700' },
});
