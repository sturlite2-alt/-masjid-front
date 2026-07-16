import { PrayerTiming } from '../types';

// Convert HH:MM (12h or 24h format) to minutes from midnight
export const timeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  
  // Clean string and try to split
  const clean = timeStr.trim();
  const parts = clean.split(':');
  if (parts.length < 2) return 0;
  
  let hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1].substring(0, 2), 10);
  
  // Handle AM/PM if present
  const isPM = /pm/i.test(clean);
  const isAM = /am/i.test(clean);
  
  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;
  
  return hours * 60 + minutes;
};

// Formats a time string into 12-hour format with AM/PM
export const format12Hour = (timeStr: string): string => {
  if (!timeStr) return '';
  const mins = timeToMinutes(timeStr);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
};

export interface PrayerStatus {
  currentPrayer: string;
  nextPrayer: string;
  nextPrayerTime: string;
  remainingSeconds: number;
}

export const getPrayerStatus = (timings: PrayerTiming, currentMins: number, secondsOffset: number = 0): PrayerStatus => {
  // Map all prayers to their start times in minutes from midnight
  const fajr = timeToMinutes(timings.fajrStart);
  const sunrise = timeToMinutes(timings.fajrEnd);
  const ishraq = timeToMinutes(timings.ishraq);
  const chasht = timeToMinutes(timings.chasht);
  const zuhr = timeToMinutes(timings.zuhrStart);
  const asr = timeToMinutes(timings.asrStart);
  const maghrib = timeToMinutes(timings.maghribStart);
  const isha = timeToMinutes(timings.ishaStart);

  let current = '';
  let next = '';
  let nextTimeStr = '';
  let nextMins = 0;

  // Determine current and next prayer based on time intervals
  if (currentMins >= 0 && currentMins < fajr) {
    current = 'Tahajjud';
    next = 'Fajr';
    nextTimeStr = timings.fajrStart;
    nextMins = fajr;
  } else if (currentMins >= fajr && currentMins < sunrise) {
    current = 'Fajr';
    next = 'Ishraq';
    nextTimeStr = timings.ishraq;
    nextMins = ishraq; // Next major prayer slot (or we can countdown to Ishraq)
  } else if (currentMins >= sunrise && currentMins < ishraq) {
    current = 'Makrooh (Sunrise)';
    next = 'Ishraq';
    nextTimeStr = timings.ishraq;
    nextMins = ishraq;
  } else if (currentMins >= ishraq && currentMins < chasht) {
    current = 'Ishraq';
    next = 'Chasht';
    nextTimeStr = timings.chasht;
    nextMins = chasht;
  } else if (currentMins >= chasht && currentMins < zuhr) {
    current = 'Chasht';
    next = 'Zuhr';
    nextTimeStr = timings.zuhrStart;
    nextMins = zuhr;
  } else if (currentMins >= zuhr && currentMins < asr) {
    current = 'Zuhr';
    next = 'Asr';
    nextTimeStr = timings.asrStart;
    nextMins = asr;
  } else if (currentMins >= asr && currentMins < maghrib) {
    current = 'Asr';
    next = 'Maghrib';
    nextTimeStr = timings.maghribStart;
    nextMins = maghrib;
  } else if (currentMins >= maghrib && currentMins < isha) {
    current = 'Maghrib';
    next = 'Isha';
    nextTimeStr = timings.ishaStart;
    nextMins = isha;
  } else {
    current = 'Isha';
    next = 'Tahajjud';
    // Tahajjud starts at midnight (00:00) next day
    nextTimeStr = '00:00';
    nextMins = 24 * 60; // 1440 mins
  }

  // Calculate remaining seconds
  // If nextMins is midnight next day and current time is past Isha,
  // we compute remaining time to 24:00 (1440 mins) + the next day's Fajr if needed.
  let diffMins = nextMins - currentMins;
  let remainingSeconds = diffMins * 60 - secondsOffset;

  if (remainingSeconds < 0) {
    remainingSeconds = 0;
  }

  return {
    currentPrayer: current.toUpperCase(),
    nextPrayer: next.toUpperCase(),
    nextPrayerTime: nextTimeStr,
    remainingSeconds,
  };
};

export const formatRemainingTime = (totalSeconds: number): string => {
  if (totalSeconds <= 0) return '0 Hours 0 Minutes 0 Seconds';
  
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'Hour' : 'Hours'}`);
  if (minutes > 0 || hours > 0) parts.push(`${minutes} ${minutes === 1 ? 'Minute' : 'Minutes'}`);
  parts.push(`${seconds} ${seconds === 1 ? 'Second' : 'Seconds'}`);

  return parts.join(' ');
};

export const getGregorianDate = (date: Date = new Date()): string => {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

export const getHijriDate = (date: Date = new Date()): string => {
  // Using built-in Intl islamic calendar formatting
  return new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date) + ' AH';
};
