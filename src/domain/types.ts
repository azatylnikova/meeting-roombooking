export type Booking = {
  id: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:mm
  end: string; // HH:mm
  title?: string;
};

export type SlotStatus = 'free' | 'past';

export type DaySlot = {
  start: string;
  end: string;
  status: SlotStatus;
};
