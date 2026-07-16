export interface PrayerTiming {
  _id?: string;
  date: string;
  tahajjudEnd: string;
  fajrStart: string;
  fajrEnd: string;
  makroohStart: string;
  makroohEnd: string;
  ishraq: string;
  chasht: string;
  zuhrStart: string;
  zuhrEnd: string;
  asrStart: string;
  asrEnd: string;
  maghribStart: string;
  maghribEnd: string;
  ishaStart: string;
  ishaEnd: string;
}

export interface Announcement {
  _id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  pinned: boolean;
  expiryDate?: string;
  order?: number;
  createdAt: string;
}

export interface Hadith {
  _id: string;
  content: string;
  source?: string;
  active: boolean;
  createdAt: string;
}

export interface Charity {
  _id?: string;
  upiId: string;
  accountName: string;
  bankName: string;
  ifsc: string;
  qrImage?: string;
}

export interface UserSession {
  token: string;
  email: string;
}
