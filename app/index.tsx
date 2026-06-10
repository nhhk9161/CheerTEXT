import React, { useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, Alert, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { HomeScreen } from '../screens/HomeScreen';
import { RoomTypeScreen } from '../screens/RoomTypeScreen';
import { CreateRoomScreen } from '../screens/CreateRoomScreen';
import { EditorScreen } from '../screens/EditorScreen';
import { HostWaitingScreen } from '../screens/HostWaitingScreen';
import { GuestWaitingScreen } from '../screens/GuestWaitingScreen';
import { useRoomStore } from '../store/useRoomStore';
import { db } from '../firebase.config';
import { ref, remove } from 'firebase/database';

type Screen =
  | 'home'
  | 'roomType'
  | 'createRoom'
  | 'editor'
  | 'hostWaiting'
  | 'guestWaiting'
  | 'fullScreen';

export default function Index() {
  const [screen, setScreen] = useState<Screen>('home');
  const [prevScreen, setPrevScreen] = useState<Screen>('home');
  const [roomType, setRoomType] = useState<'personal' | 'group'>('personal');
  const { currentRoom, userRole } = useRoomStore();

  const goFullScreen = (from: Screen) => {
    setPrevScreen(from);
    setScreen('fullScreen');
  };

  const handleRoomCreated = (id: string) => {
    if (roomType === 'personal') {
      setScreen('editor');
    } else {
      setScreen('hostWaiting');
    }
  };

  const handleEnterRoom = (id: string, role: 'host' | 'guest') => {
    if (role === 'host') {
      if (currentRoom?.type === 'personal') {
        setScreen('editor');
      } else {
        setScreen('hostWaiting');
      }
    } else {
      setScreen('guestWaiting');
    }
  };

  // 개인 방 삭제
  const handleDeletePersonalRoom = async () => {
    const doDelete = async () => {
      try {
        await remove(ref(db, `rooms/${currentRoom?.roomId}`));
        setScreen('home');
      } catch (error: any) {
        if (Platform.OS === 'web') {
          window.alert(`삭제 실패: ${error?.message}`);
        } else {
          Alert.alert('오류', `삭제 실패: ${error?.message}`);
        }
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm('방을 삭제할까요?');
      if (confirmed) doDelete();
    } else {
      Alert.alert('방 삭제', '방을 삭제할까요?', [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  if (screen === 'fullScreen') {
    return (
      <View style={styles.fullScreenWrap}>
        <StatusBar hidden />
        <EditorScreen
          fullScreen
          onBack={() => setScreen(prevScreen)}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={[
      styles.safe,
      screen === 'home' && { backgroundColor: '#6366f1' },
    ]}>
      <StatusBar style="dark" />

      {screen === 'home' && (
        <HomeScreen
          onCreateRoom={() => setScreen('roomType')}
          onEnterRoom={handleEnterRoom}
        />
      )}

      {screen === 'roomType' && (
        <RoomTypeScreen
          onSelectType={(type) => {
            setRoomType(type);
            setScreen('createRoom');
          }}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'createRoom' && (
        <CreateRoomScreen
          roomType={roomType}
          onRoomCreated={handleRoomCreated}
          onBack={() => setScreen('roomType')}
        />
      )}

      {screen === 'editor' && (
        <View style={{ flex: 1, backgroundColor: '#fff' }}>
          {/* 개인 방 에디터 헤더 */}
          <View style={styles.editorHeader}>
            <TouchableOpacity onPress={() => setScreen('home')}>
              <Text style={styles.editorBackBtn}>← 홈</Text>
            </TouchableOpacity>
            <Text style={styles.editorTitle}>
              {currentRoom?.title ?? '에디터'}
            </Text>
            {currentRoom?.type === 'personal' && (
              <TouchableOpacity onPress={handleDeletePersonalRoom}>
                <Text style={styles.editorDeleteBtn}>삭제</Text>
              </TouchableOpacity>
            )}
            {currentRoom?.type !== 'personal' && (
              <View style={{ width: 40 }} />
            )}
          </View>
          <EditorScreen
            onGoFullScreen={() => goFullScreen('editor')}
            onGoHostWaiting={
              userRole === 'host' && currentRoom?.type === 'group'
                ? () => setScreen('hostWaiting')
                : undefined
            }
            onBack={() => setScreen('home')}
          />
        </View>
      )}

      {screen === 'hostWaiting' && (
        <HostWaitingScreen
          onGoFullScreen={() => goFullScreen('hostWaiting')}
          onGoEditor={() => setScreen('editor')}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'guestWaiting' && (
        <GuestWaitingScreen
          onGoFullScreen={() => goFullScreen('guestWaiting')}
          onBack={() => setScreen('home')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8fa' },
  fullScreenWrap: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  editorBackBtn: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  editorTitle: { fontSize: 16, fontWeight: '700', color: '#111' },
  editorDeleteBtn: { fontSize: 14, color: '#ef4444', fontWeight: '600' },
});
