'use client';

import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { usePrayers } from '../hooks/usePrayers';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { useHadiths } from '../hooks/useHadiths';
import { useCharity } from '../hooks/useCharity';
import { 
  FileSpreadsheet, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  X, 
  Check, 
  QrCode, 
  LogOut, 
  BookOpen, 
  Bell, 
  HeartHandshake, 
  Calendar,
  Lock,
  Mail,
  AlertCircle,
  GraduationCap,
  Sun,
  Moon
} from 'lucide-react';
import Link from 'next/link';
import { api } from '../utils/api';

export default function AdminDashboard() {
  const { user, isAuthenticated, login, register, logout, isLoggingIn } = useAuth();
  
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  React.useEffect(() => {
    const saved = localStorage.getItem('theme') as 'light' | 'dark' || 'light';
    setTheme(saved);
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }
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
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // UI Tabs State
  const [activeTab, setActiveTab] = useState<'timings' | 'announcements' | 'hadith' | 'charity' | 'arabic-classes'>('timings');

  // Timings Tab State
  const { allTimings, upsertTiming, deleteTiming, bulkUpload } = usePrayers();
  const [isUploadingSpreadsheet, setIsUploadingSpreadsheet] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [editingTiming, setEditingTiming] = useState<any | null>(null);
  const [showAddTimingModal, setShowAddTimingModal] = useState(false);

  // WhatsApp Text State & Manual Entry State
  const [whatsappText, setWhatsappText] = useState('');
  const [manualTiming, setManualTiming] = useState({
    date: new Date().toISOString().split('T')[0],
    tahajjudEnd: '04:24',
    fajrStart: '04:24',
    fajrEnd: '05:44',
    makroohStart: '05:44',
    makroohEnd: '06:04',
    ishraq: '06:04',
    chasht: '07:14',
    zuhrStart: '12:14',
    zuhrEnd: '16:48',
    asrStart: '16:48',
    asrEnd: '18:44',
    maghribStart: '18:44',
    maghribEnd: '20:04',
    ishaStart: '20:04',
    ishaEnd: '04:24'
  });

  // Context-aware converter to database-safe 24h HH:MM format
  const convertTo24Hour = (timeStr: string, prayerName: string): string => {
    if (!timeStr) return '';
    const clean = timeStr.trim().toUpperCase();
    
    const hasAM = clean.includes('AM');
    const hasPM = clean.includes('PM');
    
    const timeOnly = clean.replace(/[AMP\s]/g, '');
    const [hStr, mStr] = timeOnly.split(':');
    let h = parseInt(hStr, 10);
    const m = mStr ? mStr.substring(0, 2) : '00';
    
    if (isNaN(h)) return '00:00';

    if (hasAM || hasPM) {
      if (hasPM && h < 12) h += 12;
      if (hasAM && h === 12) h = 0;
    } else {
      const name = prayerName.toLowerCase();
      if (
        name.includes('tahajjud') || 
        name.includes('fajr') || 
        name.includes('sunrise') || 
        name.includes('makrooh') || 
        name.includes('ishraq') || 
        name.includes('chasht')
      ) {
        if (h === 12) h = 0;
      } else {
        if (h < 12) h += 12;
      }
    }
    return `${h.toString().padStart(2, '0')}:${m}`;
  };

  // WhatsApp daily timings parser
  const parseWhatsappText = (text: string) => {
    const lines = text.split('\n').map(l => l.trim());
    const data = { ...manualTiming };

    // 1. Date parsing (e.g. "15 July 2026")
    const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    const monthAbbrs = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    
    for (const line of lines) {
      const longDateRegex = /(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/;
      const matchLong = line.match(longDateRegex);
      if (matchLong) {
        const day = parseInt(matchLong[1], 10);
        const monthStr = matchLong[2].toLowerCase();
        const year = parseInt(matchLong[3], 10);
        let monthIndex = months.indexOf(monthStr);
        if (monthIndex === -1) {
          monthIndex = monthAbbrs.indexOf(monthStr.substring(0, 3));
        }
        if (monthIndex !== -1) {
          data.date = `${year}-${(monthIndex + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
          break;
        }
      }

      const slashDateRegex = /(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/;
      const matchSlash = line.match(slashDateRegex);
      if (matchSlash) {
        const d = parseInt(matchSlash[1], 10);
        const m = parseInt(matchSlash[2], 10);
        const y = parseInt(matchSlash[3], 10);
        if (y > 2000) {
          data.date = `${y}-${m.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
        }
        break;
      }
    }

    // Helper to scan lines for time strings following labels
    const findTimeForLabel = (label: string): { start: string; end: string; single: string } => {
      let labelIndex = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(label.toLowerCase())) {
          labelIndex = i;
          break;
        }
      }

      if (labelIndex === -1) return { start: '', end: '', single: '' };

      const searchRange = lines.slice(labelIndex, labelIndex + 3);
      const rangeRegex = /(\d{1,2}:\d{2})\s*(?:➜|->|to|–|-)\s*(\d{1,2}:\d{2})/;
      const singleRegex = /(\d{1,2}:\d{2})/;

      for (const textLine of searchRange) {
        const rangeMatch = textLine.match(rangeRegex);
        if (rangeMatch) {
          return { start: rangeMatch[1], end: rangeMatch[2], single: '' };
        }
        const singleMatch = textLine.match(singleRegex);
        if (singleMatch) {
          return { start: '', end: '', single: singleMatch[1] };
        }
      }
      return { start: '', end: '', single: '' };
    };

    // Parse each slot using context-aware 24h formatting
    const tahajjud = findTimeForLabel('Tahajjud');
    if (tahajjud.single || tahajjud.start) {
      data.tahajjudEnd = convertTo24Hour(tahajjud.single || tahajjud.start, 'tahajjud');
    }

    const fajr = findTimeForLabel('Fajr');
    if (fajr.start) data.fajrStart = convertTo24Hour(fajr.start, 'fajr');
    if (fajr.end) data.fajrEnd = convertTo24Hour(fajr.end, 'sunrise');

    const makrooh = findTimeForLabel('Makrooh');
    if (makrooh.start) data.makroohStart = convertTo24Hour(makrooh.start, 'makrooh');
    if (makrooh.end) data.makroohEnd = convertTo24Hour(makrooh.end, 'makrooh');

    const ishraq = findTimeForLabel('Ishraq');
    if (ishraq.single || ishraq.start) {
      data.ishraq = convertTo24Hour(ishraq.single || ishraq.start, 'ishraq');
    }

    const chasht = findTimeForLabel('Chasht');
    if (chasht.single || chasht.start) {
      data.chasht = convertTo24Hour(chasht.single || chasht.start, 'chasht');
    }

    const zuhr = findTimeForLabel('Zuhr');
    if (zuhr.start) data.zuhrStart = convertTo24Hour(zuhr.start, 'zuhr');
    if (zuhr.end) data.zuhrEnd = convertTo24Hour(zuhr.end, 'zuhr');

    const asr = findTimeForLabel('Asr');
    if (asr.start) data.asrStart = convertTo24Hour(asr.start, 'asr');
    if (asr.end) data.asrEnd = convertTo24Hour(asr.end, 'asr');

    const maghrib = findTimeForLabel('Maghrib');
    if (maghrib.start) data.maghribStart = convertTo24Hour(maghrib.start, 'maghrib');
    if (maghrib.end) data.maghribEnd = convertTo24Hour(maghrib.end, 'maghrib');

    const isha = findTimeForLabel('Isha');
    if (isha.start) data.ishaStart = convertTo24Hour(isha.start, 'isha');
    if (isha.end) data.ishaEnd = convertTo24Hour(isha.end, 'isha');

    setManualTiming(data);
    showToast('WhatsApp daily Namaz times parsed successfully!');
  };

  // Announcements Tab State
  const { allAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement } = useAnnouncements();
  const [editingAnnouncement, setEditingAnnouncement] = useState<any | null>(null);
  const [showAddAnnouncementModal, setShowAddAnnouncementModal] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    pinned: false,
    expiryDate: '',
    order: 0
  });

  // Hadith Tab State
  const { allHadiths, createHadith, updateHadith, deleteHadith, activateHadith } = useHadiths();
  const [editingHadith, setEditingHadith] = useState<any | null>(null);
  const [showAddHadithModal, setShowAddHadithModal] = useState(false);
  const [newHadith, setNewHadith] = useState({ content: '', source: '', active: false });

  // Charity Tab State
  const { charityDetails, updateCharity } = useCharity();
  const [charityForm, setCharityForm] = useState({
    upiId: '',
    accountName: '',
    bankName: '',
    ifsc: '',
    qrImage: ''
  });
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [charitySuccess, setCharitySuccess] = useState(false);

  // Initialize Charity Form fields
  React.useEffect(() => {
    if (charityDetails) {
      setCharityForm({
        upiId: charityDetails.upiId || '',
        accountName: charityDetails.accountName || '',
        bankName: charityDetails.bankName || '',
        ifsc: charityDetails.ifsc || '',
        qrImage: charityDetails.qrImage || ''
      });
    }
  }, [charityDetails]);

  // Arabic Classes Tab State
  const [allClasses, setAllClasses] = useState<any[]>([]);
  const [newClass, setNewClass] = useState({ title: '', description: '', videoUrl: '', images: [] as string[], order: 0 });
  const [editingClass, setEditingClass] = useState<any | null>(null);
  const [contactDetailsForm, setContactDetailsForm] = useState({
    phone: '',
    email: '',
    address: '',
    whatsapp: '',
    youtube: '',
    facebook: ''
  });
  const [isSavingClass, setIsSavingClass] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);

  // Fetch classes and contact info
  const fetchClassesAndContact = async () => {
    try {
      const [classesRes, contactRes] = await Promise.all([
        api.get('/classes'),
        api.get('/contact')
      ]);
      setAllClasses(classesRes.data);
      if (contactRes.data) {
        setContactDetailsForm({
          phone: contactRes.data.phone || '',
          email: contactRes.data.email || '',
          address: contactRes.data.address || '',
          whatsapp: contactRes.data.whatsapp || '',
          youtube: contactRes.data.youtube || '',
          facebook: contactRes.data.facebook || ''
        });
      }
    } catch (err) {
      console.error('Error fetching admin Arabic classes details:', err);
    }
  };

  const moveClass = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= allClasses.length) return;
    
    const updated = [...allClasses];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    
    try {
      await Promise.all(
        updated.map((item, idx) => api.put(`/classes/${item._id}`, { order: idx }))
      );
      fetchClassesAndContact();
      showToast('Position updated successfully');
    } catch (err) {
      showToast('Failed to change order', 'error');
    }
  };

  const moveAnnouncement = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= (allAnnouncements?.length || 0)) return;
    
    const updated = [...(allAnnouncements || [])];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    
    try {
      await Promise.all(
        updated.map((item, idx) => updateAnnouncement({ id: item._id, data: { order: idx } }))
      );
      showToast('Position updated successfully');
    } catch (err) {
      showToast('Failed to change order', 'error');
    }
  };

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchClassesAndContact();
    }
  }, [isAuthenticated]);

  // Global Notification / Toast State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Unified Custom Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Auth Operations
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      if (isRegisterMode) {
        await register({ email, password });
        showToast('Admin user created successfully');
      } else {
        await login({ email, password });
        showToast('Welcome back, Admin');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Authentication operation failed.';
      setAuthError(msg);
      if (msg.includes('already exists')) {
        setIsRegisterMode(false);
      }
    }
  };

  // Timings Operations
  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excelFile) return;
    setIsUploadingSpreadsheet(true);
    try {
      const res = await bulkUpload(excelFile);
      showToast(res.message || 'Timings uploaded successfully');
      setExcelFile(null);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to import Excel sheet', 'error');
    } finally {
      setIsUploadingSpreadsheet(false);
    }
  };

  const handleSaveTiming = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = editingTiming || newAnnouncement; // placeholder
    try {
      if (editingTiming) {
        await upsertTiming(editingTiming);
        showToast('Timing modified successfully');
        setEditingTiming(null);
      }
    } catch (err) {
      showToast('Failed to save timing record', 'error');
    }
  };

  const handleAddTimingDirect = async (timingData: any) => {
    try {
      await upsertTiming(timingData);
      showToast('Timing added successfully');
      setShowAddTimingModal(false);
    } catch (err) {
      showToast('Failed to create timing', 'error');
    }
  };

  // Announcements Operations
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAnnouncement({
        ...newAnnouncement,
        order: allAnnouncements ? allAnnouncements.length : 0,
        expiryDate: newAnnouncement.expiryDate || undefined
      } as any);
      showToast('Announcement posted successfully');
      setNewAnnouncement({ title: '', description: '', priority: 'medium', pinned: false, expiryDate: '', order: 0 });
      setShowAddAnnouncementModal(false);
    } catch (err) {
      showToast('Failed to create announcement', 'error');
    }
  };

  const handleUpdateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnnouncement) return;
    try {
      await updateAnnouncement({
        id: editingAnnouncement._id,
        data: editingAnnouncement
      });
      showToast('Announcement updated successfully');
      setEditingAnnouncement(null);
    } catch (err) {
      showToast('Failed to update announcement', 'error');
    }
  };

  // Hadith Operations
  const handleCreateHadith = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createHadith(newHadith);
      showToast('Spiritual quote created successfully');
      setNewHadith({ content: '', source: '', active: false });
      setShowAddHadithModal(false);
    } catch (err) {
      showToast('Failed to create hadith', 'error');
    }
  };

  const handleUpdateHadith = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHadith) return;
    try {
      await updateHadith({
        id: editingHadith._id,
        data: editingHadith
      });
      showToast('Quote updated successfully');
      setEditingHadith(null);
    } catch (err) {
      showToast('Failed to update quote', 'error');
    }
  };

  const handleActivateHadith = async (id: string) => {
    try {
      await activateHadith(id);
      showToast('Hadith status set to active');
    } catch (err) {
      showToast('Failed to activate Hadith', 'error');
    }
  };

  // Charity Operations
  const handleCharitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCharitySuccess(false);
    try {
      await updateCharity({
        details: charityForm as any,
        qrFile: qrFile || undefined
      });
      setCharitySuccess(true);
      showToast('Charity and Bank details saved');
      setQrFile(null);
      setTimeout(() => setCharitySuccess(false), 3000);
    } catch (err) {
      showToast('Failed to update charity details', 'error');
    }
  };

  // --- RENDERS ---

  // LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8F6F1] dark:bg-[#07140b] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans transition-colors duration-300">
        <div className="max-w-md w-full mx-auto bg-white dark:bg-[#0c2518]/30 rounded-3xl border border-[#0F5132]/10 dark:border-emerald-950/40 p-8 shadow-[0_15px_40px_rgba(0,0,0,0.03)]">
          <div className="text-center mb-6">
            <span className="text-4xl" role="img" aria-label="lock">🔒</span>
            <h2 className="mt-3 text-2xl font-serif font-extrabold text-[#0F5132] dark:text-emerald-400">
              Mosque Administrator Portal
            </h2>
            <p className="mt-1.5 text-xs text-gray-500 font-medium">
              Provide credentials to configure schedules & announcements
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleAuthSubmit}>
            {authError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-xl text-xs flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 pr-4 py-3 border border-gray-200 dark:border-emerald-950/40 dark:bg-[#0c2518]/10 rounded-xl w-full text-sm focus:outline-none focus:border-[#0F5132] dark:focus:border-emerald-500 dark:text-gray-200"
                  placeholder="admin@masjid.com"
                  style={{ minHeight: '44px' }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-4 py-3 border border-gray-200 dark:border-emerald-950/40 dark:bg-[#0c2518]/10 rounded-xl w-full text-sm focus:outline-none focus:border-[#0F5132] dark:focus:border-emerald-500 dark:text-gray-200"
                  placeholder="••••••••"
                  style={{ minHeight: '44px' }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="mt-2 w-full bg-[#0F5132] text-white py-3 rounded-2xl font-bold shadow-md active:scale-98 transition-transform text-xs"
              style={{ minHeight: '44px' }}
            >
              {isLoggingIn ? 'Verifying Sessions...' : isRegisterMode ? 'Create Owner Account' : 'Authenticate Credentials'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 dark:border-emerald-950/40 flex justify-between items-center text-[10px] font-bold">
            <button
              onClick={() => setIsRegisterMode(!isRegisterMode)}
              className="text-[#0F5132] dark:text-emerald-400 hover:underline"
            >
              {isRegisterMode ? 'Back to Login' : 'Initial Setup: Register first account'}
            </button>
            <Link href="/" className="text-gray-400 hover:text-black dark:hover:text-white">
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // LOGGED-IN ADMIN CONSOLE
  return (
    <div className="min-h-screen bg-[#F8F6F1] dark:bg-[#07140b] text-[#1A1A1A] dark:text-gray-100 pb-12 font-sans transition-colors duration-300">
      
      {/* Toast Alert Banner */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold text-white transition-all flex items-center gap-2 ${
          toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
        }`}>
          {toast.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <header className="bg-white dark:bg-[#07140b]/95 backdrop-blur-md border-b border-[#0F5132]/10 dark:border-emerald-950/40 px-4 py-3 sticky top-0 z-40 shadow-sm transition-colors">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🕌</span>
            <div>
              <h1 className="text-sm font-extrabold text-[#0F5132] dark:text-emerald-400 font-serif">
                Masjid-e-Firdouse
              </h1>
              <p className="text-[9px] uppercase tracking-widest text-[#D4AF37] font-bold">
                Admin Console
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 bg-gray-100 dark:bg-emerald-950/40 rounded-full text-gray-600 dark:text-[#D4AF37] border border-gray-200/50 dark:border-emerald-900/30 active:scale-90 transition-all flex items-center justify-center"
              aria-label="Toggle theme mode"
              style={{ minHeight: '36px', minWidth: '36px' }}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button 
              onClick={logout}
              className="flex items-center gap-1 bg-rose-500/10 text-rose-600 border border-rose-500/20 px-3 py-1.5 rounded-xl text-[10px] font-extrabold hover:bg-rose-500 hover:text-white active:scale-95 transition-all"
              style={{ minHeight: '36px' }}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid Layout */}
      <div className="max-w-4xl mx-auto px-4 mt-6 grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Navigation Sidebar */}
        <aside className="md:col-span-1 bg-white dark:bg-[#0a2e1c] rounded-3xl p-4 border border-[#0F5132]/10 dark:border-emerald-900/30 shadow-sm flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible">
          {[
            { id: 'timings', label: 'Prayer Timings', icon: FileSpreadsheet },
            { id: 'announcements', label: 'Announcements', icon: Bell },
            { id: 'hadith', label: 'Daily Hadiths', icon: BookOpen },
            { id: 'charity', label: 'Charity Details', icon: HeartHandshake },
            { id: 'arabic-classes', label: 'Arabic Classes', icon: GraduationCap }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold transition-all whitespace-nowrap md:w-full ${
                  isActive 
                    ? 'bg-[#0F5132] text-white shadow-sm' 
                    : 'text-gray-500 dark:text-gray-400 hover:bg-[#F8F6F1] dark:hover:bg-emerald-950/20 active:scale-98'
                }`}
                style={{ minHeight: '44px' }}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#D4AF37]' : 'text-gray-400 dark:text-gray-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Tab Viewport */}
        <main className="md:col-span-3 bg-white dark:bg-[#0a2e1c] rounded-3xl p-6 border border-[#0F5132]/10 dark:border-emerald-900/30 shadow-sm flex flex-col gap-6">
          
          {/* TAB 1: PRAYER TIMINGS */}
          {activeTab === 'timings' && (
            <div className="flex flex-col gap-6">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <div>
                  <h2 className="text-base font-extrabold font-serif text-[#0F5132]">
                    Prayer Schedule Management
                  </h2>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    Maintain schedules by spreadsheet upload or manual tweak
                  </p>
                </div>
              </div>

              {/* Dynamic Timing Setup Options */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* OPTION 1: PASTE WHATSAPP STATUS MESSAGE */}
                <div className="border border-gray-100 dark:border-emerald-900/30 rounded-2xl p-5 bg-[#F8F6F1]/30 dark:bg-[#082416]/40 flex flex-col gap-3">
                  <h3 className="text-xs font-extrabold text-[#0F5132] dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span>📱</span>
                    <span>Option 1: Paste Daily WhatsApp Status Text</span>
                  </h3>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">
                    Paste the Namaz times message template (like Maktab-e-Riyaz times) below to extract dates and times automatically.
                  </p>
                  
                  <textarea
                    rows={8}
                    value={whatsappText}
                    onChange={(e) => setWhatsappText(e.target.value)}
                    className="border border-gray-200 dark:border-emerald-900/30 rounded-xl p-3 w-full text-xs font-medium focus:outline-none focus:border-[#0F5132] bg-white dark:bg-[#082416]"
                    placeholder={`Paste message here...\n\nExample:\n15 July 2026\nTahajjud 04:24 AM\nFajr 04:24 ➜ 05:44\nZuhr 12:14 ➜ 04:48`}
                  />

                  <button
                    type="button"
                    onClick={() => parseWhatsappText(whatsappText)}
                    disabled={!whatsappText.trim()}
                    className="bg-[#D4AF37]/15 dark:bg-[#D4AF37]/10 text-[#0F5132] dark:text-emerald-300 border border-[#D4AF37]/30 dark:border-emerald-800/40 hover:bg-[#D4AF37]/30 py-2.5 rounded-xl font-bold text-xs active:scale-98 transition-transform disabled:opacity-40"
                    style={{ minHeight: '44px' }}
                  >
                    ⚡ Auto-Parse Status Message
                  </button>
                </div>

                {/* OPTION 2: MANUAL TIMING FORM PREVIEW */}
                <div className="border border-gray-100 dark:border-emerald-900/30 rounded-2xl p-5 bg-white dark:bg-[#082416]/40 flex flex-col gap-4">
                  <h3 className="text-xs font-extrabold text-[#0F5132] dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span>✏️</span>
                    <span>Option 2: Manually Add / Edit Timing Details</span>
                  </h3>

                  <form 
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await upsertTiming(manualTiming);
                        showToast('Namaz timings saved successfully!');
                        setWhatsappText('');
                      } catch (err) {
                        showToast('Failed to save timings', 'error');
                      }
                    }} 
                    className="space-y-3.5 text-[10px] font-bold text-gray-500 dark:text-gray-400"
                  >
                    {/* Date Selector */}
                    <div>
                      <label className="block uppercase mb-1">Target Date</label>
                      <input
                        type="date"
                        required
                        value={manualTiming.date}
                        onChange={(e) => setManualTiming({ ...manualTiming, date: e.target.value })}
                        className="border border-gray-200 dark:border-emerald-900/30 rounded-xl px-3 py-2 w-full text-xs font-semibold focus:outline-none focus:border-[#0F5132] bg-white dark:bg-[#082416]"
                      />
                    </div>

                    {/* Tahajjud, Fajr, Makrooh */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block uppercase mb-1">Tahajjud End</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.tahajjudEnd}
                          onChange={(e) => setManualTiming({ ...manualTiming, tahajjudEnd: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Fajr Start</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.fajrStart}
                          onChange={(e) => setManualTiming({ ...manualTiming, fajrStart: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Fajr End (Sunrise)</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.fajrEnd}
                          onChange={(e) => setManualTiming({ ...manualTiming, fajrEnd: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                    </div>

                    {/* Makrooh, Ishraq, Chasht */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block uppercase mb-1">Makrooh Start</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.makroohStart}
                          onChange={(e) => setManualTiming({ ...manualTiming, makroohStart: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Makrooh End</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.makroohEnd}
                          onChange={(e) => setManualTiming({ ...manualTiming, makroohEnd: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Ishraq</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.ishraq}
                          onChange={(e) => setManualTiming({ ...manualTiming, ishraq: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                    </div>

                    {/* Chasht, Zuhr */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block uppercase mb-1">Chasht</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.chasht}
                          onChange={(e) => setManualTiming({ ...manualTiming, chasht: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Zuhr Start</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.zuhrStart}
                          onChange={(e) => setManualTiming({ ...manualTiming, zuhrStart: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Zuhr End</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.zuhrEnd}
                          onChange={(e) => setManualTiming({ ...manualTiming, zuhrEnd: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                    </div>

                    {/* Asr, Maghrib */}
                    <div className="grid grid-cols-4 gap-2">
                      <div>
                        <label className="block uppercase mb-1">Asr Start</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.asrStart}
                          onChange={(e) => setManualTiming({ ...manualTiming, asrStart: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Asr End</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.asrEnd}
                          onChange={(e) => setManualTiming({ ...manualTiming, asrEnd: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Maghrib Start</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.maghribStart}
                          onChange={(e) => setManualTiming({ ...manualTiming, maghribStart: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Maghrib End</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.maghribEnd}
                          onChange={(e) => setManualTiming({ ...manualTiming, maghribEnd: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                    </div>

                    {/* Isha */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block uppercase mb-1">Isha Start</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.ishaStart}
                          onChange={(e) => setManualTiming({ ...manualTiming, ishaStart: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                      <div>
                        <label className="block uppercase mb-1">Isha End</label>
                        <input
                          type="text"
                          required
                          value={manualTiming.ishaEnd}
                          onChange={(e) => setManualTiming({ ...manualTiming, ishaEnd: e.target.value })}
                          className="border border-gray-200 rounded-xl px-2.5 py-1.5 w-full font-mono text-xs font-medium focus:outline-none focus:border-[#0F5132]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-[#0F5132] text-white py-3 rounded-2xl font-bold shadow-md hover:bg-[#0A3D24] active:scale-[0.98] transition-transform text-xs"
                      style={{ minHeight: '44px' }}
                    >
                      💾 Save Daily Timing Schedule
                    </button>
                  </form>
                </div>
              </div>

              {/* Monthly Excel Bulk Import */}
              <div className="bg-[#F8F6F1]/50 border border-dashed border-[#0F5132]/20 rounded-2xl p-5 flex flex-col gap-3">
                <h3 className="text-xs font-extrabold text-[#0F5132] uppercase tracking-wider flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-[#D4AF37]" />
                  <span>Option 3: Monthly Bulk Upload (Excel Spreadsheet)</span>
                </h3>
                <p className="text-[10px] text-gray-500 font-medium">
                  Columns: <code className="bg-white px-1.5 py-0.5 border border-gray-100 rounded font-mono text-[#0F5132]">Date | Fajr | Zuhr | Asr | Maghrib | Isha</code>. Other times are calculated.
                </p>

                <form onSubmit={handleBulkUpload} className="flex gap-2 items-center mt-1">
                  <input
                    type="file"
                    accept=".xls,.xlsx"
                    onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                    className="text-xs text-gray-500 w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#0F5132]/10 file:text-[#0F5132] file:cursor-pointer"
                  />
                  {excelFile && (
                    <button
                      type="submit"
                      disabled={isUploadingSpreadsheet}
                      className="bg-[#0F5132] text-white px-4 py-2.5 rounded-xl font-bold text-xs active:scale-95 transition-transform"
                      style={{ minHeight: '38px' }}
                    >
                      {isUploadingSpreadsheet ? 'Importing...' : 'Upload'}
                    </button>
                  )}
                </form>
              </div>

              {/* Timings List / Table */}
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-extrabold text-[#1A1A1A] dark:text-gray-200 uppercase tracking-wider">
                    Timing Schedules ({allTimings?.length || 0} dates loaded)
                  </h3>
                </div>

                <div className="border border-gray-100 dark:border-emerald-900/30 rounded-2xl overflow-hidden max-h-96 overflow-y-auto text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-[#082416] font-bold border-b border-gray-100 dark:border-emerald-900/30 text-gray-700 dark:text-gray-200">
                        <th className="p-3">Date</th>
                        <th className="p-3">Fajr</th>
                        <th className="p-3">Zuhr</th>
                        <th className="p-3">Asr</th>
                        <th className="p-3">Maghrib</th>
                        <th className="p-3">Isha</th>
                        <th className="p-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/20 font-medium">
                      {allTimings && allTimings.length > 0 ? (
                        allTimings.slice(0, 10).map((t) => (
                          <tr key={t._id} className="border-b border-gray-100 dark:border-emerald-900/10">
                            <td className="p-3 font-semibold text-gray-800 dark:text-gray-200">{t.date}</td>
                            <td className="p-3 text-emerald-600 dark:text-emerald-400">{t.fajrStart}</td>
                            <td className="p-3 text-[#0F5132] dark:text-emerald-350">{t.zuhrStart}</td>
                            <td className="p-3 text-[#0F5132] dark:text-emerald-350">{t.asrStart}</td>
                            <td className="p-3 text-[#0F5132] dark:text-emerald-350">{t.maghribStart}</td>
                            <td className="p-3 text-indigo-600 dark:text-indigo-400">{t.ishaStart}</td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => {
                                  setConfirmModal({
                                    isOpen: true,
                                    title: 'Delete Prayer Timing',
                                    message: `Are you sure you want to permanently delete the prayer timings for ${t.date}?`,
                                    onConfirm: () => deleteTiming(t._id!)
                                  });
                                }}
                                className="p-2 text-rose-500 hover:text-rose-700 active:scale-90"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="p-4 text-center text-gray-400 font-semibold">
                            No timings uploaded yet. Bulk upload monthly schedule above.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                  {allTimings && allTimings.length > 10 && (
                    <div className="p-3 bg-gray-50 text-center text-[10px] text-gray-400 font-semibold border-t border-gray-100">
                      Showing newest 10 of {allTimings.length} records.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <div className="flex flex-col gap-6">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <div>
                  <h2 className="text-base font-extrabold font-serif text-[#0F5132]">
                    Announcements Manager
                  </h2>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    Post community announcements, set priorities, pin them, or assign expiries
                  </p>
                </div>
                <button
                  onClick={() => setShowAddAnnouncementModal(true)}
                  className="flex items-center gap-1 bg-[#0F5132] text-white px-3 py-2 rounded-xl text-xs font-bold active:scale-95 transition-transform"
                  style={{ minHeight: '38px' }}
                >
                  <Plus className="w-4 h-4 text-[#D4AF37]" />
                  <span>Create</span>
                </button>
              </div>

              {/* Announcement List */}
              <div className="flex flex-col gap-3">
                {allAnnouncements && allAnnouncements.length > 0 ? (
                  allAnnouncements.map((item, index) => {
                    const isExpired = item.expiryDate && new Date(item.expiryDate) < new Date();

                    return (
                      <div 
                        key={item._id} 
                        className={`border border-gray-100 dark:border-emerald-900/30 rounded-2xl p-4 shadow-sm flex justify-between items-start gap-4 bg-white dark:bg-[#082416] ${
                          item.pinned ? 'border-l-4 border-l-[#D4AF37]' : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            {item.pinned && <span className="text-[9px] text-[#D4AF37] font-bold">📌 Pinned</span>}
                          </div>
                          <h4 className="text-xs font-extrabold text-[#1A1A1A] dark:text-gray-200 mt-1 font-serif">{item.title}</h4>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 whitespace-pre-line leading-relaxed">{item.description}</p>
                          
                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                            {item.expiryDate && (
                              <p className={`text-[9px] font-bold ${isExpired ? 'text-rose-500' : 'text-gray-400'}`}>
                                {isExpired ? '🔴 Expired' : '⏰ Expires'}: {new Date(item.expiryDate).toLocaleDateString()}
                              </p>
                            )}

                            {/* Up/Down Arrow Reordering */}
                            <div className="flex items-center gap-1 bg-gray-50 dark:bg-emerald-950/10 border border-gray-100 dark:border-emerald-900/10 px-2 py-0.5 rounded-lg">
                              <span className="text-[8px] text-gray-400 font-bold uppercase mr-1">Position:</span>
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => moveAnnouncement(index, 'up')}
                                className="p-0.5 hover:bg-gray-200 dark:hover:bg-emerald-900/20 text-gray-600 dark:text-emerald-400 rounded disabled:opacity-30 disabled:pointer-events-none"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                disabled={index === allAnnouncements.length - 1}
                                onClick={() => moveAnnouncement(index, 'down')}
                                className="p-0.5 hover:bg-gray-200 dark:hover:bg-emerald-900/20 text-gray-600 dark:text-emerald-400 rounded disabled:opacity-30 disabled:pointer-events-none"
                              >
                                ▼
                              </button>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {isExpired ? (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const newExpiry = new Date();
                                  newExpiry.setDate(newExpiry.getDate() + 7);
                                  await updateAnnouncement({ id: item._id, data: { expiryDate: newExpiry.toISOString() } });
                                  showToast('Announcement reactivated for 7 days!');
                                } catch (err) {
                                  showToast('Failed to reactivate', 'error');
                                }
                              }}
                              className="bg-[#0F5132]/10 text-[#0F5132] hover:bg-[#0F5132] hover:text-white px-2 py-1 rounded-xl text-[10px] font-extrabold transition-all"
                            >
                              Reactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await updateAnnouncement({ id: item._id, data: { expiryDate: new Date('2000-01-01').toISOString() } });
                                  showToast('Announcement deactivated!');
                                } catch (err) {
                                  showToast('Failed to deactivate', 'error');
                                }
                              }}
                              className="bg-rose-50/80 dark:bg-rose-950/10 text-rose-600 hover:bg-rose-600 hover:text-white px-2 py-1 rounded-xl text-[10px] font-extrabold transition-all"
                            >
                              Deactivate
                            </button>
                          )}

                          <button
                            onClick={() => setEditingAnnouncement(item)}
                            className="p-2 text-gray-500 hover:text-[#0F5132] dark:hover:text-emerald-400 active:scale-90"
                            title="Edit announcement"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              setConfirmModal({
                                isOpen: true,
                                title: 'Delete Announcement',
                                message: `Are you sure you want to permanently delete the announcement "${item.title}"?`,
                                onConfirm: () => deleteAnnouncement(item._id)
                              });
                            }}
                            className="p-2 text-rose-500 hover:text-rose-700 active:scale-90"
                            title="Delete announcement"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center text-xs text-gray-400 font-semibold p-8 border border-dashed border-gray-100 rounded-2xl">
                    No announcements posted. Click Create to post one.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: DAILY HADITHS */}
          {activeTab === 'hadith' && (
            <div className="flex flex-col gap-6">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <div>
                  <h2 className="text-base font-extrabold font-serif text-[#0F5132]">
                    Daily Hadith & Quotes
                  </h2>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    Maintain a repository of spiritual quotes and toggle which one is active
                  </p>
                </div>
                <button
                  onClick={() => setShowAddHadithModal(true)}
                  className="flex items-center gap-1 bg-[#0F5132] text-white px-3 py-2 rounded-xl text-xs font-bold active:scale-95 transition-transform"
                  style={{ minHeight: '38px' }}
                >
                  <Plus className="w-4 h-4 text-[#D4AF37]" />
                  <span>Create</span>
                </button>
              </div>

              {/* Hadith List */}
              <div className="flex flex-col gap-3">
                {allHadiths && allHadiths.length > 0 ? (
                  allHadiths.map((item) => (
                    <div 
                      key={item._id} 
                      className={`border border-gray-100 dark:border-emerald-900/30 rounded-2xl p-4 shadow-sm flex justify-between items-start gap-4 bg-white dark:bg-[#082416] ${
                        item.active ? 'border-2 border-[#0F5132]' : ''
                      }`}
                    >
                      <div className="flex flex-col gap-1">
                        <p className="text-xs font-serif font-medium italic text-[#1A1A1A] dark:text-gray-200">"{item.content}"</p>
                        {item.source && <span className="text-[9px] uppercase font-bold text-[#D4AF37] mt-1">— {item.source}</span>}
                        {item.active && (
                          <span className="text-[9px] bg-[#0F5132]/10 text-[#0F5132] border border-[#0F5132]/20 font-bold px-2 py-0.5 rounded-full mt-2 w-max uppercase tracking-wider">
                            Active Dashboard Hadith
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {!item.active && (
                          <button
                            onClick={() => handleActivateHadith(item._id)}
                            className="bg-[#0F5132]/10 text-[#0F5132] hover:bg-[#0F5132] hover:text-white px-2.5 py-1.5 rounded-xl text-[10px] font-extrabold transition-all"
                          >
                            Activate
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setConfirmModal({
                              isOpen: true,
                              title: 'Delete Hadith / Quote',
                              message: `Are you sure you want to permanently delete this spiritual quote: "${item.content.substring(0, 40)}..."?`,
                              onConfirm: () => deleteHadith(item._id)
                            });
                          }}
                          className="p-2 text-rose-500 hover:text-rose-700 active:scale-90"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-xs text-gray-400 font-semibold p-8 border border-dashed border-gray-100 rounded-2xl">
                    No spiritual quotes found. Click Create to add one.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CHARITY DETAILS */}
          {activeTab === 'charity' && (
            <div className="flex flex-col gap-6">
              <div className="pb-3 border-b border-gray-100">
                <h2 className="text-base font-extrabold font-serif text-[#0F5132]">
                  Charity & Bank Management
                </h2>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                  Update bank accounts, UPI address, and QR codes for Sadaqah support
                </p>
              </div>

              <form onSubmit={handleCharitySubmit} className="space-y-4 text-xs font-semibold">
                {charitySuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-xl text-xs flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    <span>Charity bank profiles updated successfully.</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Account Name
                    </label>
                    <input
                      type="text"
                      required
                      value={charityForm.accountName}
                      onChange={(e) => setCharityForm({ ...charityForm, accountName: e.target.value })}
                      className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                      placeholder="e.g. Masjid-E-Firdouse Trust"
                      style={{ minHeight: '44px' }}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      required
                      value={charityForm.bankName}
                      onChange={(e) => setCharityForm({ ...charityForm, bankName: e.target.value })}
                      className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                      placeholder="e.g. State Bank of India"
                      style={{ minHeight: '44px' }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      required
                      value={charityForm.ifsc}
                      onChange={(e) => setCharityForm({ ...charityForm, ifsc: e.target.value })}
                      className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                      placeholder="e.g. SBIN0001234"
                      style={{ minHeight: '44px' }}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      UPI ID
                    </label>
                    <input
                      type="text"
                      required
                      value={charityForm.upiId}
                      onChange={(e) => setCharityForm({ ...charityForm, upiId: e.target.value })}
                      className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                      placeholder="e.g. masjid@upi"
                      style={{ minHeight: '44px' }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                    Upload UPI QR Code (Image File)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                    className="text-xs text-gray-500 w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#0F5132]/10 file:text-[#0F5132] file:cursor-pointer"
                  />
                  {charityForm.qrImage && (
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="w-16 h-16 border border-gray-100 p-1.5 bg-[#F8F6F1] rounded-lg">
                        <img 
                          src={charityForm.qrImage} 
                          alt="Current QR Code Preview" 
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span className="text-[10px] text-gray-400 font-semibold">Current QR code loaded in system.</span>
                    </div>
                  )}
                </div>

              </form>
            </div>
          )}

          {/* TAB 5: ARABIC CLASSES & CONTACT MANAGEMENT */}
          {activeTab === 'arabic-classes' && (
            <div className="flex flex-col gap-8">
              
              {/* SECTION A: CLASSES (BLOG POSTS) LIST & CREATION */}
              <div className="flex flex-col gap-6 pb-6 border-b border-gray-100">
                <div className="pb-3 border-b border-gray-100 flex justify-between items-center">
                  <div>
                    <h2 className="text-base font-extrabold font-serif text-[#0F5132]">
                      Arabic Classes & Blogs
                    </h2>
                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                      Create and delete lesson blogs containing text, videos, and multi-image sliders
                    </p>
                  </div>
                </div>

                {/* Create Lesson Form */}
                <form 
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newClass.title || !newClass.description) {
                      showToast('Title and description are required', 'error');
                      return;
                    }
                    setIsSavingClass(true);
                    try {
                      if (editingClass) {
                        await api.put(`/classes/${editingClass._id}`, newClass);
                        showToast('Class post updated successfully!');
                        setEditingClass(null);
                      } else {
                        await api.post('/classes', {
                          ...newClass,
                          order: allClasses.length
                        });
                        showToast('Class post published successfully!');
                      }
                      setNewClass({ title: '', description: '', videoUrl: '', images: [], order: 0 });
                      fetchClassesAndContact();
                    } catch (err) {
                      showToast(editingClass ? 'Failed to update class post' : 'Failed to create class post', 'error');
                    } finally {
                      setIsSavingClass(false);
                    }
                  }} 
                  className="space-y-4 text-xs font-semibold bg-[#F8F6F1]/30 dark:bg-emerald-950/5 border border-dashed border-[#0F5132]/25 dark:border-emerald-900/20 p-5 rounded-3xl"
                >
                  <h3 className="text-xs font-extrabold text-[#0F5132] dark:text-emerald-400 uppercase tracking-wider">
                    {editingClass ? '📝 Edit Class Post' : '📝 Create New Class Post'}
                  </h3>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Class Title</label>
                      <input
                        type="text"
                        required
                        value={newClass.title}
                        onChange={(e) => setNewClass({ ...newClass, title: e.target.value })}
                        className="border border-gray-200 dark:border-emerald-950/40 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132] dark:focus:border-emerald-500 bg-white dark:bg-[#0c2518]/20 dark:text-gray-200"
                        placeholder="e.g. Quranic Arabic for Beginners"
                        style={{ minHeight: '44px' }}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Description / Content</label>
                      <textarea
                        required
                        rows={4}
                        value={newClass.description}
                        onChange={(e) => setNewClass({ ...newClass, description: e.target.value })}
                        className="border border-gray-200 dark:border-emerald-950/40 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132] dark:focus:border-emerald-500 bg-white dark:bg-[#0c2518]/20 dark:text-gray-200"
                        placeholder="Detail class timing, requirements, curriculum..."
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">YouTube Video URL (Optional)</label>
                      <input
                        type="url"
                        value={newClass.videoUrl}
                        onChange={(e) => setNewClass({ ...newClass, videoUrl: e.target.value })}
                        className="border border-gray-200 dark:border-emerald-950/40 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132] dark:focus:border-emerald-500 bg-white dark:bg-[#0c2518]/20 dark:text-gray-200"
                        placeholder="e.g. https://www.youtube.com/embed/XXXXX or watch link"
                        style={{ minHeight: '44px' }}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Upload Slider Images (Choose Multiple)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          const promises = files.map(file => {
                            return new Promise<string>((resolve) => {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                resolve(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            });
                          });
                          Promise.all(promises).then(base64s => {
                            setNewClass({ ...newClass, images: base64s });
                            showToast(`${base64s.length} images loaded into carousel!`);
                          });
                        }}
                        className="text-xs text-gray-500 w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#0F5132]/10 file:text-[#0F5132] file:cursor-pointer"
                      />
                      {newClass.images.length > 0 && (
                        <div className="flex gap-2.5 mt-3 overflow-x-auto py-1">
                          {newClass.images.map((base64, index) => (
                            <div key={index} className="w-16 h-12 border border-gray-200 bg-[#F8F6F1] rounded-lg overflow-hidden flex-shrink-0 relative">
                              <img src={base64} alt={`Upload preview ${index}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = newClass.images.filter((_, idx) => idx !== index);
                                  setNewClass({ ...newClass, images: updated });
                                }}
                                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[8px] flex items-center justify-center font-bold active:scale-90"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={isSavingClass}
                      className="bg-[#0F5132] text-white py-3 px-6 rounded-2xl font-bold active:scale-95 transition-transform"
                      style={{ minHeight: '44px' }}
                    >
                      {isSavingClass ? 'Saving...' : editingClass ? '💾 Save Changes' : '📢 Publish Arabic Class'}
                    </button>
                    {editingClass && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingClass(null);
                          setNewClass({ title: '', description: '', videoUrl: '', images: [], order: 0 });
                        }}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 px-6 rounded-2xl font-bold active:scale-95 transition-transform"
                        style={{ minHeight: '44px' }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                {/* Existing Classes List */}
                <div className="space-y-3 mt-4">
                  <h3 className="text-xs font-extrabold text-[#1A1A1A] dark:text-gray-200 uppercase tracking-wider">
                    Published Class Posts ({allClasses.length})
                  </h3>
                  
                  {allClasses.length > 0 ? (
                    allClasses.map((item, index) => (
                      <div key={item._id} className="border border-gray-100 dark:border-emerald-900/30 rounded-2xl p-4 shadow-sm flex justify-between items-start gap-4 bg-white dark:bg-[#082416]">
                        <div>
                          <h4 className="text-xs font-extrabold text-[#1A1A1A] dark:text-gray-200 font-serif">{item.title}</h4>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{item.description}</p>
                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                            {item.videoUrl && <span className="text-[8px] font-bold bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">🎥 Video Included</span>}
                            {item.images.length > 0 && <span className="text-[8px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">🖼️ {item.images.length} Slider Images</span>}
                            
                            {/* Up/Down Arrow Reordering */}
                            <div className="flex items-center gap-1 bg-gray-50 dark:bg-emerald-950/10 border border-gray-100 dark:border-emerald-900/10 px-2 py-0.5 rounded-lg">
                              <span className="text-[8px] text-gray-400 font-bold uppercase mr-1">Position:</span>
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => moveClass(index, 'up')}
                                className="p-0.5 hover:bg-gray-200 dark:hover:bg-emerald-900/20 text-gray-600 dark:text-emerald-400 rounded disabled:opacity-30 disabled:pointer-events-none"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                disabled={index === allClasses.length - 1}
                                onClick={() => moveClass(index, 'down')}
                                className="p-0.5 hover:bg-gray-200 dark:hover:bg-emerald-900/20 text-gray-600 dark:text-emerald-400 rounded disabled:opacity-30 disabled:pointer-events-none"
                              >
                                ▼
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClass(item);
                              setNewClass({
                                title: item.title,
                                description: item.description,
                                videoUrl: item.videoUrl || '',
                                images: item.images || [],
                                order: item.order || 0
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="p-2 text-gray-500 hover:text-[#0F5132] dark:hover:text-emerald-400 active:scale-90"
                            title="Edit class post"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmModal({
                                isOpen: true,
                                title: 'Delete Class Post',
                                message: `Are you sure you want to permanently delete the class post "${item.title}"? This will remove all its images and text.`,
                                onConfirm: async () => {
                                  try {
                                    await api.delete(`/classes/${item._id}`);
                                    showToast('Class post deleted!');
                                    fetchClassesAndContact();
                                  } catch (err) {
                                    showToast('Failed to delete post', 'error');
                                  }
                                }
                              });
                            }}
                            className="p-2 text-rose-500 hover:text-rose-700 active:scale-90"
                            title="Delete class post"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-xs text-gray-400 font-semibold p-8 border border-dashed border-gray-100 rounded-2xl">
                      No classes published. Use the form above to add one.
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION B: CONTACT DETAILS & SOCIAL LINKS */}
              <div className="flex flex-col gap-6">
                <div className="pb-3 border-b border-gray-100">
                  <h2 className="text-sm font-extrabold text-[#0F5132] font-serif uppercase tracking-wider">
                    ⚙️ Contact & Social Media Links Settings
                  </h2>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    Update phone, emails, physical address, and links displayed to mobile visitors
                  </p>
                </div>

                <form 
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setIsSavingContact(true);
                    try {
                      await api.post('/contact', contactDetailsForm);
                      showToast('Contact details updated successfully!');
                    } catch (err) {
                      showToast('Failed to save contact settings', 'error');
                    } finally {
                      setIsSavingContact(false);
                    }
                  }} 
                  className="space-y-4 text-xs font-semibold"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Phone Number</label>
                      <input
                        type="text"
                        value={contactDetailsForm.phone}
                        onChange={(e) => setContactDetailsForm({ ...contactDetailsForm, phone: e.target.value })}
                        className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                        placeholder="e.g. +91 86322 12345"
                        style={{ minHeight: '44px' }}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Email Address</label>
                      <input
                        type="email"
                        value={contactDetailsForm.email}
                        onChange={(e) => setContactDetailsForm({ ...contactDetailsForm, email: e.target.value })}
                        className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                        placeholder="e.g. contact@masjid.com"
                        style={{ minHeight: '44px' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Physical Address</label>
                    <textarea
                      rows={2}
                      value={contactDetailsForm.address}
                      onChange={(e) => setContactDetailsForm({ ...contactDetailsForm, address: e.target.value })}
                      className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                      placeholder="e.g. Ali Nagar, Guntur, AP, India"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">WhatsApp (Digits Only)</label>
                      <input
                        type="text"
                        value={contactDetailsForm.whatsapp}
                        onChange={(e) => setContactDetailsForm({ ...contactDetailsForm, whatsapp: e.target.value.replace(/\D/g, '') })}
                        className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                        placeholder="e.g. 918632212345"
                        style={{ minHeight: '44px' }}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">YouTube Channel URL</label>
                      <input
                        type="url"
                        value={contactDetailsForm.youtube}
                        onChange={(e) => setContactDetailsForm({ ...contactDetailsForm, youtube: e.target.value })}
                        className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                        placeholder="https://youtube.com/@channel"
                        style={{ minHeight: '44px' }}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Facebook Page URL</label>
                      <input
                        type="url"
                        value={contactDetailsForm.facebook}
                        onChange={(e) => setContactDetailsForm({ ...contactDetailsForm, facebook: e.target.value })}
                        className="border border-gray-200 rounded-xl px-3 py-2.5 w-full font-medium focus:outline-none focus:border-[#0F5132]"
                        placeholder="https://facebook.com/page"
                        style={{ minHeight: '44px' }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingContact}
                    className="bg-[#0F5132] text-white py-3 px-6 rounded-2xl font-bold active:scale-95 transition-transform"
                    style={{ minHeight: '44px' }}
                  >
                    {isSavingContact ? 'Saving...' : '💾 Update Contact & Social Settings'}
                  </button>
                </form>
              </div>

            </div>
          )}

        </main>

      </div>

      {/* MODAL: ADD ANNOUNCEMENT */}
      {showAddAnnouncementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setShowAddAnnouncementModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="bg-white dark:bg-[#07140b] rounded-3xl p-6 max-w-sm w-full relative z-10 border border-[#D4AF37]/20 dark:border-emerald-900/30 shadow-2xl flex flex-col gap-4 text-xs font-semibold">
            <h3 className="text-sm font-extrabold text-[#0F5132] font-serif">Create New Announcement</h3>
            
            <form onSubmit={handleCreateAnnouncement} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={newAnnouncement.title}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={newAnnouncement.description}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, description: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={newAnnouncement.expiryDate}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, expiryDate: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                />
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="pinned"
                  checked={newAnnouncement.pinned}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, pinned: e.target.checked })}
                  className="w-4 h-4 border-gray-200 text-[#0F5132] focus:ring-0 rounded"
                />
                <label htmlFor="pinned" className="text-[11px] text-gray-600 font-bold">
                  Pin Announcement (Pin at top of board)
                </label>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAnnouncementModal(false)}
                  className="bg-gray-100 px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#0F5132] text-white px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform"
                >
                  Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ANNOUNCEMENT */}
      {editingAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEditingAnnouncement(null)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="bg-white dark:bg-[#07140b] rounded-3xl p-6 max-w-sm w-full relative z-10 border border-[#D4AF37]/20 dark:border-emerald-900/30 shadow-2xl flex flex-col gap-4 text-xs font-semibold">
            <h3 className="text-sm font-extrabold text-[#0F5132] font-serif">Edit Announcement</h3>
            
            <form onSubmit={handleUpdateAnnouncement} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editingAnnouncement.title || ''}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, title: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={editingAnnouncement.description || ''}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, description: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={editingAnnouncement.expiryDate ? new Date(editingAnnouncement.expiryDate).toISOString().split('T')[0] : ''}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, expiryDate: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                />
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="editPinned"
                  checked={editingAnnouncement.pinned || false}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, pinned: e.target.checked })}
                  className="w-4 h-4 border-gray-200 text-[#0F5132] focus:ring-0 rounded"
                />
                <label htmlFor="editPinned" className="text-[11px] text-gray-600 font-bold">
                  Pin Announcement (Pin at top of board)
                </label>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAnnouncement(null)}
                  className="bg-gray-100 px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#0F5132] text-white px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD HADITH */}
      {showAddHadithModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setShowAddHadithModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="bg-white dark:bg-[#07140b] rounded-3xl p-6 max-w-sm w-full relative z-10 border border-[#D4AF37]/20 dark:border-emerald-900/30 shadow-2xl flex flex-col gap-4 text-xs font-semibold">
            <h3 className="text-sm font-extrabold text-[#0F5132] font-serif">Create Hadith / Spiritual Quote</h3>
            
            <form onSubmit={handleCreateHadith} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Hadith Content</label>
                <textarea
                  required
                  rows={4}
                  value={newHadith.content}
                  onChange={(e) => setNewHadith({ ...newHadith, content: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                  placeholder="The best among you are those who..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Source / Citation</label>
                <input
                  type="text"
                  value={newHadith.source}
                  onChange={(e) => setNewHadith({ ...newHadith, source: e.target.value })}
                  className="border border-gray-200 rounded-xl px-3 py-2 w-full font-medium"
                  placeholder="e.g. Sahih al-Bukhari"
                />
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="hadithActive"
                  checked={newHadith.active}
                  onChange={(e) => setNewHadith({ ...newHadith, active: e.target.checked })}
                  className="w-4 h-4 border-gray-200 text-[#0F5132] focus:ring-0 rounded"
                />
                <label htmlFor="hadithActive" className="text-[11px] text-gray-600 font-bold">
                  Activate immediately (Deactivates current hadith)
                </label>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddHadithModal(false)}
                  className="bg-gray-100 px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#0F5132] text-white px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UNIFIED CONFIRMATION */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })} 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
          />
          <div className="bg-white dark:bg-[#07140b] rounded-3xl p-6 max-w-sm w-full relative z-10 border border-rose-500/20 dark:border-rose-950/40 shadow-2xl flex flex-col gap-4 text-xs font-semibold">
            {/* Warning Icon and Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-600 flex items-center justify-center text-lg flex-shrink-0">
                ⚠️
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-rose-800 font-serif leading-tight">
                  {confirmModal.title}
                </h3>
                <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">
                  Confirm Destructive Action
                </p>
              </div>
            </div>

            {/* Message */}
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-300 font-semibold bg-gray-50 dark:bg-[#082416] p-3.5 rounded-2xl border border-gray-100 dark:border-emerald-900/30">
              {confirmModal.message}
            </p>

            {/* Actions */}
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                className="bg-gray-100 text-gray-700 hover:bg-gray-200 px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform"
                style={{ minHeight: '38px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal({ ...confirmModal, isOpen: false });
                }}
                className="bg-rose-600 text-white hover:bg-rose-700 px-4 py-2.5 rounded-xl font-bold active:scale-95 transition-transform shadow-md"
                style={{ minHeight: '38px' }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
