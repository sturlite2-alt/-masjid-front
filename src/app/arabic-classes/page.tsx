'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, Clock, Sun, Moon } from 'lucide-react';
import axios from 'axios';
import dynamic from 'next/dynamic';

const PwaInstallHandler = dynamic(() => import('../../components/PwaInstallHandler'), { ssr: false });

interface ArabicClassPost {
  _id: string;
  title: string;
  description: string;
  videoUrl?: string;
  images: string[];
  createdAt: string;
}

interface ContactInfo {
  phone: string;
  email: string;
  address: string;
  whatsapp?: string;
  youtube?: string;
  facebook?: string;
}

export default function ArabicClassesPage() {
  const [classes, setClasses] = useState<ArabicClassPost[]>([]);
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [selectedImg, setSelectedImg] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('theme') as 'light' | 'dark' || 'light';
    setTheme(saved);
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('theme', next);
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Fetch data from backend API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesRes, contactRes] = await Promise.all([
          axios.get('http://localhost:5000/api/classes'),
          axios.get('http://localhost:5000/api/contact')
        ]);
        setClasses(classesRes.data);
        setContact(contactRes.data);
      } catch (err) {
        console.error('Error fetching Arabic classes page data:', err);
        setError('Unable to load classes. Please check if backend is running.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-[#F8F6F1] dark:bg-[#07140b] text-[#1A1A1A] dark:text-gray-100 font-sans antialiased pb-16 select-none transition-colors duration-300">
      
      {/* 1. HEADER */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#07140b]/95 backdrop-blur-md border-b border-[#0F5132]/10 dark:border-emerald-950/40 shadow-[0_2px_15px_rgba(15,81,50,0.05)] px-4 py-3">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Link 
              href="/" 
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-emerald-950/55 rounded-full active:scale-90 transition-transform text-gray-500 dark:text-gray-400 flex items-center justify-center"
              aria-label="Go back to dashboard"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </Link>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-[#0F5132] dark:text-emerald-400 font-serif">
                Arabic & Tajweed Classes
              </h1>
              <p className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                Masjid-E-Firdouse Maktab
              </p>
            </div>
          </div>

          <button
            onClick={toggleTheme}
            className="p-2 bg-gray-100 dark:bg-emerald-950/40 rounded-full text-gray-600 dark:text-[#D4AF37] border border-gray-200/50 dark:border-emerald-900/30 active:scale-90 transition-all flex items-center justify-center"
            aria-label="Toggle theme mode"
            style={{ minHeight: '36px', minWidth: '36px' }}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-md mx-auto px-4 mt-6 flex flex-col gap-8">
        
        {isLoading && (
          <div className="text-center py-12 text-sm text-gray-400 font-bold">
            <span className="inline-block animate-spin mr-2">⏳</span> Loading classes and schedules...
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-4 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {!isLoading && !error && classes.length === 0 && (
          <div className="bg-white border border-[#0F5132]/10 text-gray-400 rounded-2xl p-8 text-xs font-semibold text-center">
            No class schedules posted yet.
          </div>
        )}

        {/* Classes List */}
        {!isLoading && !error && classes.map((c) => (
          <ClassCard key={c._id} classPost={c} onImageClick={setSelectedImg} />
        ))}

        {/* 2. CONTACT DETAILS SECTION */}
        {contact && (
          <div className="bg-white dark:bg-[#0a2e1c] border border-[#0F5132]/10 dark:border-emerald-900/30 rounded-3xl p-6 shadow-[0_4px_20px_rgba(15,81,50,0.02)] flex flex-col gap-5 mt-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#0F5132] dark:text-emerald-400 font-serif uppercase tracking-wider">
                Contact & Inquiries
              </h2>
              <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                Reach out to the Imam or administrators for enrollment details
              </p>
            </div>

            <div className="flex flex-col gap-4 text-xs font-semibold text-gray-600 dark:text-gray-300">
              <a 
                href={`tel:${contact.phone}`} 
                className="flex items-center gap-3 p-3 bg-[#F8F6F1]/50 dark:bg-[#082416] border border-[#0F5132]/5 dark:border-emerald-900/10 rounded-2xl active:scale-98 transition-transform"
              >
                <Phone className="w-4 h-4 text-[#D4AF37]" />
                <span>{contact.phone}</span>
              </a>

              <a 
                href={`mailto:${contact.email}`} 
                className="flex items-center gap-3 p-3 bg-[#F8F6F1]/50 dark:bg-[#082416] border border-[#0F5132]/5 dark:border-emerald-900/10 rounded-2xl active:scale-98 transition-transform"
              >
                <Mail className="w-4 h-4 text-[#D4AF37]" />
                <span className="break-all">{contact.email}</span>
              </a>

              <div 
                className="flex items-start gap-3 p-3 bg-[#F8F6F1]/50 dark:bg-[#082416] border border-[#0F5132]/5 dark:border-emerald-900/10 rounded-2xl"
              >
                <MapPin className="w-4 h-4 text-[#D4AF37] flex-shrink-0 mt-0.5" />
                <span className="leading-relaxed">{contact.address}</span>
              </div>
            </div>

            {/* Social Links Panel */}
            <div className="flex justify-center gap-4 pt-2 border-t border-gray-100 dark:border-emerald-950/40">
              {contact.whatsapp && (
                <a 
                  href={`https://wa.me/${contact.whatsapp}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/20 flex items-center justify-center active:scale-90 transition-transform"
                  aria-label="WhatsApp"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.704 1.459h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                </a>
              )}

              {contact.youtube && (
                <a 
                  href={contact.youtube} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center active:scale-90 transition-transform"
                  aria-label="YouTube Channel"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.518 0-9.388.508a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11c1.87.508 9.388.508 9.388.508s7.518 0 9.388-.508a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>
              )}

              {contact.facebook && (
                <a 
                  href={contact.facebook} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-blue-600/10 text-blue-600 border border-blue-600/20 flex items-center justify-center active:scale-90 transition-transform"
                  aria-label="Facebook Page"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
              )}
            </div>
          </div>
        )}

      </main>

      {/* Fullscreen Image Lightbox Overlay */}
      {selectedImg && (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center animate-fade-in transition-all">
          <button 
            type="button"
            onClick={() => setSelectedImg(null)}
            className="absolute top-4 left-4 p-2.5 bg-black/40 hover:bg-black/70 text-white rounded-full active:scale-95 transition-all z-50 flex items-center justify-center border border-white/10"
            style={{ minHeight: '44px', minWidth: '44px' }}
            aria-label="Close image view"
          >
            <ArrowLeft className="w-6 h-6 text-white" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedImg}
            alt="Full view"
            className="max-w-full max-h-full object-contain select-none"
          />
        </div>
      )}

      <PwaInstallHandler />
    </div>
  );
}

// Child component to manage individual class cards and their carousels
function ClassCard({ classPost, onImageClick }: { classPost: ArabicClassPost; onImageClick: (src: string) => void }) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const autoPlayTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Parse YouTube video to be responsive
  const getEmbedVideo = (url?: string) => {
    if (!url) return null;
    let embedUrl = url;
    // Standardize watch links to embed links if necessary
    if (url.includes('youtube.com/watch?v=')) {
      embedUrl = url.replace('youtube.com/watch?v=', 'youtube.com/embed/');
    } else if (url.includes('youtu.be/')) {
      embedUrl = url.replace('youtu.be/', 'youtube.com/embed/');
    }
    return (
      <div className="aspect-video w-full rounded-2xl overflow-hidden shadow-sm border border-gray-100 bg-black mt-3">
        <iframe
          src={embedUrl}
          title={classPost.title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  };

  // Touch Swipe Scroll Monitor
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const width = scrollContainerRef.current.clientWidth;
    const scrollLeft = scrollContainerRef.current.scrollLeft;
    const index = Math.round(scrollLeft / width);
    setActiveImageIndex(index);
  };

  // Automatic slide rotation
  useEffect(() => {
    if (!classPost.images || classPost.images.length <= 1) return;

    const startAutoPlay = () => {
      autoPlayTimerRef.current = setInterval(() => {
        if (!scrollContainerRef.current) return;
        const width = scrollContainerRef.current.clientWidth;
        const nextIndex = (activeImageIndex + 1) % classPost.images.length;
        
        scrollContainerRef.current.scrollTo({
          left: nextIndex * width,
          behavior: 'smooth'
        });
      }, 4000); // Rotate slide every 4 seconds
    };

    startAutoPlay();

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [activeImageIndex, classPost.images]);

  // Clean description rendering with paragraphs
  const renderDescription = (text: string) => {
    return text.split('\n').map((paragraph, idx) => (
      <p key={idx} className="mt-2 text-xs leading-relaxed text-gray-500 dark:text-gray-300 font-medium">
        {paragraph}
      </p>
    ));
  };

  const formattedDate = new Date(classPost.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="bg-white dark:bg-[#0a2e1c] border border-[#0F5132]/10 dark:border-emerald-900/30 rounded-3xl p-5 shadow-[0_4px_25px_rgba(15,81,50,0.03)] flex flex-col gap-4">
      
      {/* Title & Description */}
      <div>
        <h2 className="text-sm font-extrabold text-[#0F5132] dark:text-emerald-400 font-serif leading-tight">
          {classPost.title}
        </h2>
        <div className="mt-1">
          {renderDescription(classPost.description)}
        </div>
      </div>

      {/* Image Slider Section */}
      {classPost.images && classPost.images.length > 0 && (
        <div className="relative w-full overflow-hidden rounded-2xl shadow-sm border border-gray-100 dark:border-emerald-950/40 group">
          
          {/* Scroll Snap Slider */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none'
            }}
          >
            {classPost.images.map((imgSrc, idx) => (
              <div 
                key={idx}
                className="w-full flex-shrink-0 snap-center aspect-[4/3] relative bg-[#F8F6F1]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgSrc}
                  alt={`Slide ${idx + 1} for ${classPost.title}`}
                  className="w-full h-full object-contain select-none cursor-pointer"
                  draggable={false}
                  onClick={() => onImageClick(imgSrc)}
                />
              </div>
            ))}
          </div>

          {/* Dots Indicator overlay */}
          {classPost.images.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/30 backdrop-blur-sm px-2 py-1 rounded-full pointer-events-none">
              {classPost.images.map((_, idx) => (
                <div 
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                    idx === activeImageIndex ? 'bg-[#D4AF37]' : 'bg-white/40'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Video IFrame Section */}
      {classPost.videoUrl && getEmbedVideo(classPost.videoUrl)}

    </div>
  );
}
