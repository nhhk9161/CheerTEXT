import { create } from 'zustand';
import { db } from '../firebase.config';
import { ref, set as firebaseSet } from 'firebase/database';

export type BackgroundType = 'solid' | 'gradient';
export type TextAlign = 'left' | 'center' | 'right';

export interface ThemeData {
  backgroundColor: string;
  backgroundType: BackgroundType;
  gradientColors: [string, string];
  text: string;
  textColor: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  isScrolling: boolean;
  textAlign: TextAlign;
}

export interface ThemeState extends ThemeData {
  setBackgroundColor: (color: string) => void;
  setBackgroundType: (type: BackgroundType) => void;
  setGradientColors: (colors: [string, string]) => void;
  setText: (text: string) => void;
  setTextColor: (color: string) => void;
  setFontSize: (size: number) => void;
  setFontWeight: (weight: 'normal' | 'bold') => void;
  setIsScrolling: (v: boolean) => void;
  setTextAlign: (align: TextAlign) => void;
  loadTheme: (data: ThemeData) => void;
  saveToFirebase: (roomId: string) => Promise<void>;
  resetTheme: () => void;
}

const defaultTheme: ThemeData = {
  backgroundColor: '#1a1a2e',
  backgroundType: 'solid',
  gradientColors: ['#1a1a2e', '#16213e'],
  text: '함께 응원해요! 🔥',
  textColor: '#ffffff',
  fontSize: 32,
  fontWeight: 'bold',
  isScrolling: false,
  textAlign: 'center',
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  ...defaultTheme,

  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setBackgroundType: (type) => set({ backgroundType: type }),
  setGradientColors: (colors) => set({ gradientColors: colors }),
  setText: (text) => set({ text }),
  setTextColor: (color) => set({ textColor: color }),
  setFontSize: (size) => set({ fontSize: size }),
  setFontWeight: (weight) => set({ fontWeight: weight }),
  setIsScrolling: (v) => set({ isScrolling: v }),
  setTextAlign: (align) => set({ textAlign: align }),
  resetTheme: () => set(defaultTheme),

  // Firebase에서 불러온 테마를 스토어에 적용
  loadTheme: (data: ThemeData) => set({ ...data }),

  // 현재 스토어 상태를 Firebase에 저장
  saveToFirebase: async (roomId: string) => {
    const state = get();
    const themeData: ThemeData = {
      backgroundColor: state.backgroundColor,
      backgroundType: state.backgroundType,
      gradientColors: state.gradientColors,
      text: state.text,
      textColor: state.textColor,
      fontSize: state.fontSize,
      fontWeight: state.fontWeight,
      isScrolling: state.isScrolling,
      textAlign: state.textAlign,
    };
    await firebaseSet(ref(db, `rooms/${roomId}/theme`), themeData);
  },
}));
