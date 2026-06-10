import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const UID_KEY = 'cheertext_uid';

export const saveUid = async (uid: string) => {
  if (Platform.OS === 'web') {
    localStorage.setItem(UID_KEY, uid);
  } else {
    await SecureStore.setItemAsync(UID_KEY, uid);
  }
};

export const loadUid = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    return localStorage.getItem(UID_KEY);
  } else {
    return await SecureStore.getItemAsync(UID_KEY);
  }
};

export const clearUid = async () => {
  if (Platform.OS === 'web') {
    localStorage.removeItem(UID_KEY);
  } else {
    await SecureStore.deleteItemAsync(UID_KEY);
  }
};
