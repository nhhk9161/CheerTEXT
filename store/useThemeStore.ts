import { create } from 'zustand';

export type BackgroundType = 'solid' | 'gradient';
export type TextAlign = 'left' | 'center' | 'right';

export interface ThemeState {
  backgroundColor: string;
  backgroundType: BackgroundType;
  gradientColors: [string, string];
  text: string;
  textColor: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  isScrolling: boolean;
  textAlign: TextAlign;

  setBackgroundColor: (color: string) => void;
  setBackgroundType: (type: BackgroundType) => void;
  setGradientColors: (colors: [string, string]) => void;
  setText: (text: string) => void;
  setTextColor: (color: string) => void;
  setFontSize: (size: number) => void;
  setFontWeight: (weight: 'normal' | 'bold') => void;
  setIsScrolling: (v: boolean) => void;
  setTextAlign: (align: TextAlign) => void;
  resetTheme: () => void;
}

const defaultTheme = {
  backgroundColor: '#1a1a2e',
  backgroundType: 'solid' as BackgroundType,
  gradientColors: ['#1a1a2e', '#16213e'] as [string, string],
  text: '안녕하세요!\n나만의 테마를 꾸며보세요 ✨',
  textColor: '#ffffff',
  fontSize: 24,
  fontWeight: 'bold' as const,
  isScrolling: false,
  textAlign: 'center' as TextAlign,
};

export const useThemeStore = create<ThemeState>((set) => ({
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
}));
