import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
} from 'react-native';

interface Props {
  onSelectType: (type: 'personal' | 'group') => void;
  onBack: () => void;
}

export function RoomTypeScreen({ onSelectType, onBack }: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>← 돌아가기</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={styles.title}>어떻게 사용할까요?</Text>
        <Text style={styles.sub}>사용 목적에 맞게 선택해주세요</Text>

        {/* 개인 카드 */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => onSelectType('personal')}
        >
          <Text style={styles.cardEmoji}>🙋</Text>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>개인</Text>
            <Text style={styles.cardDesc}>나 혼자 응원 문구를 만들고{'\n'}전체화면으로 바로 띄워요</Text>
          </View>
          <Text style={styles.cardArrow}>›</Text>
        </TouchableOpacity>

        {/* 단체 카드 */}
        <TouchableOpacity
          style={[styles.card, styles.cardGroup]}
          onPress={() => onSelectType('group')}
        >
          <Text style={styles.cardEmoji}>👥</Text>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>단체</Text>
            <Text style={styles.cardDesc}>방을 만들고 참가자들과{'\n'}함께 같은 문구를 띄워요</Text>
          </View>
          <Text style={styles.cardArrow}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8fa' },
  backBtn: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 10 },
  backBtnText: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  title: { fontSize: 26, fontWeight: '800', color: '#111', marginBottom: 8 },
  sub: { fontSize: 14, color: '#999', marginBottom: 32 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#6366f1',
  },
  cardGroup: {
    borderColor: '#0F6E56',
  },
  cardEmoji: { fontSize: 36, marginRight: 16 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#111', marginBottom: 6 },
  cardDesc: { fontSize: 13, color: '#666', lineHeight: 20 },
  cardArrow: { fontSize: 24, color: '#ccc' },
});
