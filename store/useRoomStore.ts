import { create } from 'zustand';

export type RoomType = 'personal' | 'group';
export type UserRole = 'host' | 'guest';

export interface Room {
  roomId: string;
  title: string;
  createdAt: number;
  hostId: string;
  isLive: boolean;
  type: RoomType;
  expiryAt?: number;
  liveOffAt?: number;
}

export interface RoomState {
  currentRoom: Room | null;
  userRole: UserRole | null;
  userId: string | null;

  setCurrentRoom: (room: Room) => void;
  setUserRole: (role: UserRole) => void;
  setUserId: (id: string) => void;
  clearRoom: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  currentRoom: null,
  userRole: null,
  userId: null,

  setCurrentRoom: (room) => set({ currentRoom: room }),
  setUserRole: (role) => set({ userRole: role }),
  setUserId: (id) => set({ userId: id }),
  clearRoom: () => set({ currentRoom: null, userRole: null }),
}));
