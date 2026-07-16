'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePrayers } from '../hooks/usePrayers';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { useHadiths } from '../hooks/useHadiths';
import { useCharity } from '../hooks/useCharity';
import {
  getGregorianDate,
  getHijriDate,
  getPrayerStatus,
  formatRemainingTime,
  format12Hour,
  timeToMinutes
} from '../utils/dateHelper';
import { 
  Clock, 
  Volume2, 
  MapPin, 
  HeartHandshake, 
  BookOpen, 
  Bell, 
  QrCode, 
  Copy, 
  Check, 
  ChevronRight, 
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  AlertCircle,
  Sun,
  Moon
} from 'lucide-react';
import Link from 'next/link';

type Language = 'en' | 'ur' | 'te';

const translations = {
  en: {
    title: 'Masjid-e-Firdouse',
    dailyPrayer: 'Daily Prayer Timings',
    ends: 'Ends',
    remaining: 'Remaining',
    active: 'Active',
    islamicHijri: 'Islamic Hijri',
    gregorian: 'Gregorian',
    tahajjud: 'Tahajjud',
    fajr: 'Fajr',
    ishraq: 'Ishraq',
    chasht: 'Chasht',
    zuhr: 'Zuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
    liveTimings: 'Live Timings',
    remainingLabel: 'Remaining until the next prayer call begins.',
    next: 'Next',
    currentInterval: 'Current Interval',
    syncing: 'Syncing...',
    warningTitle: 'Timings Not Uploaded For Today',
    warningSubtitle: 'The displayed timings are fallback schedules uploaded on:',
  },
  ur: {
    title: 'مسجدِ فردوس',
    dailyPrayer: 'روزانہ نماز کے اوقات',
    ends: 'اختتام',
    remaining: 'باقی وقت',
    active: 'جاری',
    islamicHijri: 'اسلامی ہجری',
    gregorian: 'عیسوی تاریخ',
    tahajjud: 'تہجد',
    fajr: 'فجر',
    ishraq: 'اشراق',
    chasht: 'چاشت',
    zuhr: 'ظہر',
    asr: 'عصر',
    maghrib: 'مغرب',
    isha: 'عشاء',
    liveTimings: 'لائیو اوقات',
    remainingLabel: 'اگلی اذان شروع ہونے میں باقی وقت۔',
    next: 'اگلی نماز',
    currentInterval: 'جاری وقت',
    syncing: 'مطابقت پذیری...',
    warningTitle: 'آج کے اوقات اپ لوڈ نہیں کیے گئے',
    warningSubtitle: 'دکھائے گئے اوقات اس تاریخ کے ہیں:',
  },
  te: {
    title: 'మస్జిద్-ఎ-ఫిర్దౌస్',
    dailyPrayer: 'రోజువారీ ప్రార్థన సమయాలు',
    ends: 'ముగుస్తుంది',
    remaining: 'మిగిలి ఉంది',
    active: 'సక్రియంగా ఉంది',
    islamicHijri: 'ఇస్లామిక్ హిజ్రీ',
    gregorian: 'గ్రెగోరియన్',
    tahajjud: 'తహజ్జుద్',
    fajr: 'ఫజర్',
    ishraq: 'ఇష్రాక్',
    chasht: 'చాష్త్',
    zuhr: 'జుహర్',
    asr: 'అసర్',
    maghrib: 'మగ్రిబ్',
    isha: 'ఇషా',
    liveTimings: 'లైవ్ సమయాలు',
    remainingLabel: 'తదుపరి ప్రార్థన పిలుపు ప్రారంభం కావడానికి మిగిలిన సమయం.',
    next: 'తదుపరి',
    currentInterval: 'ప్రస్తుత సమయం',
    syncing: 'సమకాలీకరిస్తోంది...',
    warningTitle: 'ఈరోజు సమయాలు అప్‌లోడ్ చేయబడలేదు',
    warningSubtitle: 'ప్రదర్శించబడుతున్న సమయాలు ఈ తేదీన అప్‌లోడ్ చేసినవి:',
  }
};

export default function Dashboard({ onBack }: { onBack?: () => void }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [lang, setLang] = useState<Language>('en');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' || 'light';
    setTheme(savedTheme);
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }

    const savedLang = localStorage.getItem('lang') as Language || 'en';
    setLang(savedLang);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('theme', next);
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }
  };

  const changeLanguage = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('lang', newLang);
  };

  const t = translations[lang];

  // Custom API hooks
  const { todayTiming, isTodayLoading, todayError } = usePrayers();
  const { activeAnnouncements, isActiveLoading } = useAnnouncements();
  const { activeHadith, isActiveLoading: isHadithLoading } = useHadiths();
  const { charityDetails, isLoading: isCharityLoading } = useCharity();

  // Check if today's timings are missing and it is past 6 AM
  const getTodayDateString = () => {
    const d = currentTime;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${year}-${month}-${day}`;
  };
  const todayStr = getTodayDateString();
  const isPast6AM = currentTime.getHours() >= 6;
  const isTimingFallback = todayTiming && todayTiming.date !== todayStr;
  const showUploadWarning = isPast6AM && isTimingFallback;

  // Tick clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Format current live clock
  const timeFormatted = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const dayName = currentTime.toLocaleDateString('en-US', { weekday: 'long' });

  // Compute current & next prayer if timings are loaded
  const currentMins = currentTime.getHours() * 60 + currentTime.getMinutes();
  const secondsOffset = currentTime.getSeconds();
  
  const prayerStatus = todayTiming
    ? getPrayerStatus(todayTiming, currentMins, secondsOffset)
    : { currentPrayer: 'LOADING...', nextPrayer: 'LOADING...', nextPrayerTime: '--:--', remainingSeconds: 0 };

  const prayerNames = [
    { key: 'tahajjud', display: 'Tahajjud', start: '12:00 AM', end: todayTiming?.tahajjudEnd },
    { key: 'fajr', display: 'Fajr', start: todayTiming?.fajrStart, end: todayTiming?.fajrEnd },
    { key: 'ishraq', display: 'Ishraq', start: todayTiming?.ishraq, end: todayTiming?.chasht },
    { key: 'chasht', display: 'Chasht', start: todayTiming?.chasht, end: todayTiming?.zuhrStart },
    { key: 'zuhr', display: 'Zuhr', start: todayTiming?.zuhrStart, end: todayTiming?.asrStart },
    { key: 'asr', display: 'Asr', start: todayTiming?.asrStart, end: todayTiming?.maghribStart },
    { key: 'maghrib', display: 'Maghrib', start: todayTiming?.maghribStart, end: todayTiming?.ishaStart },
    { key: 'isha', display: 'Isha', start: todayTiming?.ishaStart, end: todayTiming?.fajrStart } // Isha ends at next Fajr
  ];

  // Framer Motion Variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { type: 'spring', stiffness: 100, damping: 15 } as const
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] dark:bg-[#07140b] text-[#1A1A1A] dark:text-gray-100 font-sans antialiased pb-12 selection:bg-[#0F5132]/20 select-none transition-colors duration-300">
      
      {/* 1. HEADER */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#07140b]/95 backdrop-blur-md border-b border-[#0F5132]/10 dark:border-emerald-950/40 shadow-[0_2px_15px_rgba(15,81,50,0.05)] px-4 py-3">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            {onBack && (
              <button 
                onClick={onBack} 
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-emerald-950/55 rounded-full active:scale-90 transition-transform text-gray-500 dark:text-gray-400 flex items-center justify-center"
                aria-label="Go back to entrance screen"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
            )}
            <div className="flex items-center gap-2">
              <span className="text-2xl" role="img" aria-label="mosque">🕌</span>
              <div>
                <h1 className="text-base font-extrabold tracking-tight text-[#0F5132] dark:text-emerald-400 font-serif">
                  {t.title}
                </h1>
                <p className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                  Digital Timing Portal
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <select
              value={lang}
              onChange={(e) => changeLanguage(e.target.value as Language)}
              className="bg-gray-100 dark:bg-emerald-950/40 text-gray-700 dark:text-[#D4AF37] text-[10px] font-extrabold border border-gray-200/50 dark:border-emerald-900/30 rounded-xl px-2 py-1.5 focus:outline-none cursor-pointer active:scale-95 transition-all"
              style={{ minHeight: '36px' }}
            >
              <option value="en" className="dark:bg-[#07140b]">EN</option>
              <option value="ur" className="dark:bg-[#07140b]">اردو</option>
              <option value="te" className="dark:bg-[#07140b]">TEL</option>
            </select>

            <button
              onClick={toggleTheme}
              className="p-2 bg-gray-100 dark:bg-emerald-950/40 rounded-full text-gray-600 dark:text-[#D4AF37] border border-gray-200/50 dark:border-emerald-900/30 active:scale-90 transition-all flex items-center justify-center"
              aria-label="Toggle theme mode"
              style={{ minHeight: '36px', minWidth: '36px' }}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <Link 
              href="/arabic-classes" 
              className="relative text-[10px] font-extrabold uppercase bg-amber-500/10 text-amber-700 dark:text-amber-500 border border-amber-500/20 px-3 py-1.5 rounded-full flex items-center gap-1.5 animate-pulse active:scale-95 transition-all select-none"
              aria-label="View Arabic Classes"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <span>Arabic Classes</span>
            </Link>
          </div>
        </div>
      </header>

      {todayError && (todayError as any).response?.status !== 404 && (
        <div className="max-w-md mx-auto w-full px-4 mt-4">
          <div className="bg-amber-500/10 border border-amber-500/20 px-4 py-3 rounded-2xl text-[11px] text-amber-800 font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-600 animate-pulse" />
            <span>Connection offline. Displaying default schedule. Reconnecting...</span>
          </div>
        </div>
      )}

      {todayError && (todayError as any).response?.status === 404 && (
        <div className="max-w-md mx-auto w-full px-4 mt-4">
          <div className="bg-amber-500/10 border border-amber-500/20 px-4 py-3 rounded-2xl text-[11px] text-amber-800 font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-600 animate-pulse" />
            <span>Timings schedule is empty. Log into the Admin Panel to upload your monthly sheet.</span>
          </div>
        </div>
      )}

      <main className="max-w-md mx-auto px-4 mt-4 flex flex-col gap-6">

        {/* Live Dates & Clock Banner */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white dark:bg-[#0c2518]/30 rounded-3xl p-5 border border-[#0F5132]/10 dark:border-emerald-950/40 shadow-[0_8px_30px_rgba(0,0,0,0.02)] relative overflow-hidden"
        >
          {/* Subtle Arabesque Background Watermark */}
          <div className="absolute right-0 bottom-0 w-32 h-32 opacity-[0.03] text-[#0F5132] dark:text-emerald-400 pointer-events-none">
            <span className="text-9xl" role="img" aria-label="pattern">🕌</span>
          </div>

          <div className="flex flex-col gap-1 z-10 relative">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-[#D4AF37] tracking-wider uppercase">
                {dayName}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-[#0F5132]/70 dark:text-emerald-300 font-semibold bg-[#0F5132]/5 dark:bg-emerald-950/20 px-2 py-1 rounded-full border border-transparent dark:border-emerald-900/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                {t.liveTimings}
              </div>
            </div>
            
            <h2 className="text-3xl font-extrabold text-[#0F5132] dark:text-emerald-300 font-mono tracking-tight my-1">
              {timeFormatted}
            </h2>

            <div className="border-t border-[#0F5132]/10 dark:border-emerald-950/40 my-1 pt-2 flex flex-col gap-0.5">
              <p className="text-sm font-bold text-[#1A1A1A] dark:text-gray-200 flex justify-between">
                <span>{t.islamicHijri}:</span>
                <span className="text-[#0F5132] dark:text-[#D4AF37]">{getHijriDate(currentTime)}</span>
              </p>
              <p className="text-xs text-[#1A1A1A]/60 dark:text-gray-400 flex justify-between font-medium">
                <span>{t.gregorian}:</span>
                <span>{getGregorianDate(currentTime)}</span>
              </p>
            </div>
          </div>
        </motion.div>

        {/* 2 & 3. HERO: CURRENT & NEXT PRAYER COUNTDOWN */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="bg-gradient-to-br from-[#0F5132] to-[#0A3D24] text-white rounded-3xl p-6 shadow-[0_20px_40px_rgba(15,81,50,0.25)] border border-[#D4AF37]/20 relative overflow-hidden"
        >
          {/* Subtle Golden Glow Circle */}
          <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full bg-[#D4AF37]/10 blur-3xl pointer-events-none" />
          
          <div className="flex flex-col gap-4 z-10 relative">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                  {t.currentInterval}
                </p>
                <h3 className="text-3xl font-serif font-extrabold tracking-wide mt-1 text-[#F8F6F1] shadow-glow">
                  {t[prayerStatus.currentPrayer?.toLowerCase() as keyof typeof t] || prayerStatus.currentPrayer}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                <Volume2 className="w-5 h-5 text-[#D4AF37] animate-pulse" />
              </div>
            </div>

            <div className="bg-black/25 backdrop-blur-sm rounded-2xl p-4 border border-white/10 flex flex-col gap-1">
              <p className="text-[9px] uppercase tracking-[0.15em] text-white/80 font-extrabold">
                {t.next}: <span className="text-[#D4AF37]">{t[prayerStatus.nextPrayer?.toLowerCase() as keyof typeof t] || prayerStatus.nextPrayer}</span> ({prayerStatus.nextPrayerTime ? format12Hour(prayerStatus.nextPrayerTime) : '--:--'})
              </p>
              <h4 className="text-xl font-semibold font-mono tracking-tight mt-1 text-white">
                {formatRemainingTime(prayerStatus.remainingSeconds)}
              </h4>
              <p className="text-[10px] text-white/50 font-medium">
                {t.remainingLabel}
              </p>
            </div>
          </div>
        </motion.div>

        {/* 4. PRAYER TIMINGS GRID */}
        <section className="flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-serif font-bold text-[#0F5132] dark:text-emerald-400 flex items-center gap-1.5">
              <span>📅</span> {t.dailyPrayer}
            </h3>
            <span className="text-[10px] bg-[#D4AF37]/10 dark:bg-emerald-950/20 text-[#0F5132] dark:text-[#D4AF37] font-extrabold border border-[#D4AF37]/20 dark:border-emerald-900/30 px-2 py-1 rounded-full uppercase tracking-wider transition-colors">
              {todayTiming ? todayTiming.date : t.syncing}
            </span>
          </div>

          {showUploadWarning && todayTiming && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 text-xs font-semibold text-amber-800 flex items-center gap-3">
              <span className="text-lg flex-shrink-0">⚠️</span>
              <div>
                <p className="font-extrabold font-serif">{t.warningTitle}</p>
                <p className="text-[10px] text-amber-700/80 font-medium mt-0.5 leading-normal">
                  {t.warningSubtitle} <span className="font-mono font-bold underline">{todayTiming.date}</span>.
                </p>
              </div>
            </div>
          )}

          {isTodayLoading ? (
            // Skeleton Loader
            <div className="grid grid-cols-2 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white animate-pulse h-24 rounded-2xl border border-gray-100" />
              ))}
            </div>
          ) : (
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-3"
            >
              {prayerNames.map((prayer) => {
                const isCurrent = prayerStatus.currentPrayer === prayer.display.toUpperCase();
                
                return (
                  <motion.div
                    key={prayer.key}
                    variants={cardVariants}
                    whileTap={{ scale: 0.98 }}
                    className={`relative bg-white dark:bg-[#0c2518]/30 rounded-2xl p-4 border transition-all duration-300 ${
                      isCurrent
                        ? 'border-[#0F5132] dark:border-emerald-500 shadow-[0_0_20px_rgba(15,81,50,0.15)] bg-gradient-to-b from-white dark:from-[#0c2518]/60 to-[#0F5132]/5 dark:to-emerald-950/20'
                        : 'border-[#0F5132]/10 dark:border-emerald-950/40 hover:border-[#0F5132]/30 dark:hover:border-emerald-900/30 shadow-[0_4px_15px_rgba(0,0,0,0.01)]'
                    }`}
                  >
                    {/* Glowing highlight ribbon for active prayer */}
                    {isCurrent && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 bg-[#0F5132] text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                        <span className="w-1 h-1 rounded-full bg-[#D4AF37] animate-ping"></span>
                        {t.active}
                      </div>
                    )}

                    <span className="text-xs text-[#1A1A1A]/50 dark:text-gray-400 font-bold uppercase tracking-wider block">
                      {t[prayer.key as keyof typeof t] || prayer.display}
                    </span>

                    <div className="mt-2 flex flex-col gap-0.5">
                      <p className="text-sm font-extrabold text-[#0F5132] dark:text-emerald-300">
                        {prayer.start ? format12Hour(prayer.start) : '--:--'}
                      </p>
                      
                      {prayer.end && prayer.end !== prayer.start && (
                        <p className="text-[10px] text-[#1A1A1A]/60 dark:text-gray-300 font-semibold flex items-center gap-0.5">
                          <span className="opacity-40">{t.ends}:</span>
                          <span>{format12Hour(prayer.end)}</span>
                        </p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </section>

        {/* 5. ANNOUNCEMENTS SECTION */}
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-serif font-bold text-[#0F5132] flex items-center gap-1.5">
            <span>📢</span> Announcements
          </h3>

          {isActiveLoading ? (
            <div className="bg-white animate-pulse h-32 rounded-2xl" />
          ) : !activeAnnouncements || activeAnnouncements.length === 0 ? (
            <div className="bg-white/50 border border-dashed border-[#0F5132]/20 rounded-2xl p-6 text-center text-xs text-[#1A1A1A]/50 font-semibold">
              No active announcements at this time.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {activeAnnouncements.map((item) => {
                return (
                  <motion.div
                    key={item._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`bg-white dark:bg-[#0c2518]/30 rounded-2xl p-4 border border-[#0F5132]/10 dark:border-emerald-950/40 shadow-sm relative overflow-hidden ${
                      item.pinned ? 'border-l-4 border-l-[#D4AF37]' : ''
                    }`}
                  >
                    {item.pinned && (
                      <span className="absolute top-2 right-2 text-[10px] font-bold text-[#D4AF37] bg-[#D4AF37]/5 px-2 py-0.5 rounded-full border border-[#D4AF37]/10 flex items-center gap-0.5">
                        📌 Pinned
                      </span>
                    )}

                    <h4 className="text-sm font-extrabold text-[#1A1A1A] dark:text-gray-200 mt-1 pr-16 font-serif">
                      {item.title}
                    </h4>
                    
                    <p className="text-xs text-[#1A1A1A]/70 dark:text-gray-300 leading-relaxed mt-1 whitespace-pre-line font-medium">
                      {item.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* 6. HADITH OF THE DAY */}
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-serif font-bold text-[#0F5132] dark:text-emerald-400 flex items-center gap-1.5">
            <span>📜</span> Hadith & Spiritual Quotes
          </h3>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-[#0c2518]/30 rounded-3xl p-5 border border-[#D4AF37]/30 dark:border-emerald-900/30 shadow-md relative overflow-hidden text-center"
            style={{
              backgroundImage: 'radial-gradient(circle at top right, rgba(212,175,55,0.05) 0%, transparent 50%)'
            }}
          >
            {/* Elegant Arabesque Borders */}
            <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-3" />

            {isHadithLoading ? (
              <div className="animate-pulse flex flex-col gap-2">
                <div className="h-4 bg-gray-100 rounded w-5/6 mx-auto" />
                <div className="h-4 bg-gray-100 rounded w-3/4 mx-auto" />
                <div className="h-3 bg-gray-100 rounded w-1/3 mx-auto mt-2" />
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <p 
                  className="text-sm font-serif font-medium italic text-[#1A1A1A] leading-relaxed px-2 select-text"
                  style={{ wordSpacing: '1px' }}
                >
                  "{activeHadith?.content}"
                </p>
                {activeHadith?.source && (
                  <span className="text-[10px] uppercase font-bold tracking-widest text-[#D4AF37]">
                    — {activeHadith.source}
                  </span>
                )}
              </div>
            )}
            
            <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-4" />
          </motion.div>
        </section>

        {/* 7. CHARITY SECTION */}
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-serif font-bold text-[#0F5132] dark:text-emerald-400 flex items-center gap-1.5">
            <span>🤝</span> Sadaqah & Donation
          </h3>

          <div className="bg-white dark:bg-[#0c2518]/30 rounded-3xl p-5 border border-[#0F5132]/10 dark:border-emerald-950/40 shadow-sm flex flex-col gap-4">
            <div className="flex gap-4 items-center">
              <div className="w-12 h-12 rounded-2xl bg-[#0F5132]/5 dark:bg-emerald-950/20 flex items-center justify-center border border-[#0F5132]/10 dark:border-emerald-900/30 flex-shrink-0">
                <HeartHandshake className="w-6 h-6 text-[#0F5132] dark:text-emerald-400" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-[#1A1A1A] dark:text-gray-200 font-serif">
                  Support Masjid Operations
                </h4>
                <p className="text-xs text-gray-500 font-medium">
                  Contribute to maintenance, utilities, and events.
                </p>
              </div>
            </div>

            {isCharityLoading ? (
              <div className="animate-pulse h-24 bg-gray-100 rounded-xl" />
            ) : (
              <div className="flex flex-col gap-3 bg-[#F8F6F1]/50 dark:bg-emerald-950/10 p-4 rounded-2xl border border-gray-100 dark:border-emerald-900/20 text-xs">
                {/* Account Name */}
                <div className="flex justify-between items-center py-1.5 border-b border-gray-100/50 dark:border-emerald-950/40">
                  <span className="text-gray-400 font-semibold">Account Name</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-[#1A1A1A] dark:text-gray-200 text-right">
                      {charityDetails?.accountName}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(charityDetails?.accountName || '', 'accountName')}
                      className="p-1 text-gray-400 hover:text-[#0F5132] dark:hover:text-emerald-400 active:scale-90"
                      aria-label="Copy account name"
                    >
                      {copiedField === 'accountName' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Bank Name */}
                <div className="flex justify-between items-center py-1.5 border-b border-gray-100/50 dark:border-emerald-950/40">
                  <span className="text-gray-400 font-semibold">Bank Name</span>
                  <span className="font-extrabold text-[#1A1A1A] dark:text-gray-200">
                    {charityDetails?.bankName}
                  </span>
                </div>

                {/* IFSC */}
                <div className="flex justify-between items-center py-1.5 border-b border-gray-100/50 dark:border-emerald-950/40">
                  <span className="text-gray-400 font-semibold">IFSC Code</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-extrabold text-[#1A1A1A] dark:text-gray-200">
                      {charityDetails?.ifsc}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(charityDetails?.ifsc || '', 'ifsc')}
                      className="p-1 text-gray-400 hover:text-[#0F5132] dark:hover:text-emerald-400 active:scale-90"
                      aria-label="Copy IFSC Code"
                    >
                      {copiedField === 'ifsc' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* UPI ID */}
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-gray-400 font-semibold">UPI Address</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-extrabold text-[#0F5132] dark:text-emerald-400 select-all">
                      {charityDetails?.upiId}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(charityDetails?.upiId || '', 'upiId')}
                      className="p-1 text-gray-400 hover:text-[#0F5132] dark:hover:text-emerald-400 active:scale-90"
                      aria-label="Copy UPI Address"
                    >
                      {copiedField === 'upiId' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* QR Code Action Button */}
                {charityDetails?.qrImage && (
                  <button
                    onClick={() => setShowQrModal(true)}
                    className="mt-3 flex items-center justify-center gap-2 bg-[#0F5132] text-white py-3 rounded-2xl font-extrabold shadow-sm active:scale-[0.98] transition-transform text-xs"
                    style={{ minHeight: '44px' }}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Display Donation UPI QR Code</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

      </main>

      {/* 8. FOOTER */}
      <footer className="mt-12 text-center max-w-md mx-auto px-4 border-t border-[#0F5132]/5 pt-6 text-[10px] text-gray-400 font-semibold flex flex-col gap-1">
        <p>© 2026 Masjid-e-Firdouse. All rights reserved.</p>
        <p>Created for spiritual community support. Touch targets optimized for accessibility.</p>
        <Link href="/admin" className="text-[#0F5132] hover:text-[#D4AF37] underline mt-1 text-[11px]">
          Portal Administrator Panel
        </Link>
      </footer>

      {/* UPI QR CODE MODAL OVERLAY */}
      <AnimatePresence>
        {showQrModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowQrModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-3xl p-6 max-w-xs w-full relative z-10 border border-[#D4AF37]/30 text-center shadow-2xl flex flex-col gap-4"
            >
              <button
                onClick={() => setShowQrModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black focus:outline-none"
                aria-label="Close QR Modal"
              >
                <X className="w-4 h-4" />
              </button>

              <h4 className="text-sm font-extrabold text-[#0F5132] font-serif pr-6">
                Scan QR Code to Pay
              </h4>
              <p className="text-[10px] text-gray-400 font-medium">
                Supports all UPI apps (GPay, PhonePe, Paytm, BHIM)
              </p>

              {/* QR Image Frame */}
              <div className="mx-auto bg-[#F8F6F1] p-3 rounded-2xl border border-gray-100 w-48 h-48 flex items-center justify-center relative overflow-hidden">
                <img 
                  src={charityDetails?.qrImage} 
                  alt="UPI QR Code" 
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              <div className="flex flex-col gap-1 bg-[#F8F6F1] p-2.5 rounded-xl border border-gray-100">
                <p className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">UPI ID</p>
                <p className="text-xs font-mono font-bold text-[#0F5132] break-all">{charityDetails?.upiId}</p>
              </div>

              <button
                onClick={() => setShowQrModal(false)}
                className="bg-[#0F5132] text-white py-2.5 rounded-xl font-bold active:scale-[0.98] transition-transform text-xs"
                style={{ minHeight: '44px' }}
              >
                Done
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
