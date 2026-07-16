'use client';

import React, { useState, useEffect } from 'react';
import { Download, X, HelpCircle } from 'lucide-react';

export default function PwaInstallHandler() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // 1. Register the Service Worker
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then((reg) => {
            console.log('PWA Service Worker registered on scope:', reg.scope);
          })
          .catch((err) => {
            console.warn('PWA Service Worker registration failed:', err);
          });
      });
    }

    // 2. Capture the PWA install prompt trigger
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent default browser install bar from showing
      e.preventDefault();
      // Store the event so it can be triggered later
      setDeferredPrompt(e);
      
      // Check if user dismissed it in this browsing session
      const isDismissed = sessionStorage.getItem('pwa_install_dismissed');
      if (!isDismissed) {
        // Delay popup slightly to let users view initial gate transition
        setTimeout(() => {
          setIsVisible(true);
        }, 3000);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    // Hide our custom banner UI
    setIsVisible(false);
    
    // Trigger the native installation prompt
    deferredPrompt.prompt();
    
    // Wait for the user to resolve the prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User installation choice outcome: ${outcome}`);
    
    // Clear prompt state (can only be used once)
    setDeferredPrompt(null);
  };

  const handleDismissClick = () => {
    setIsVisible(false);
    // Mark as dismissed in session storage so it doesn't interrupt their current session
    sessionStorage.setItem('pwa_install_dismissed', 'true');
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:max-w-sm z-50 animate-slide-up">
      <div className="bg-[#0F5132] text-white border border-[#D4AF37]/30 rounded-3xl p-5 shadow-[0_10px_35px_rgba(0,0,0,0.3)] flex flex-col gap-4 relative overflow-hidden">
        
        {/* Ambient gold radial background glow */}
        <div className="absolute -right-20 -bottom-20 w-44 h-44 rounded-full bg-[#D4AF37]/5 pointer-events-none blur-3xl" />

        {/* Close Button */}
        <button
          onClick={handleDismissClick}
          className="absolute top-3.5 right-3.5 p-1 text-white/75 hover:text-white hover:bg-white/10 rounded-full transition-colors active:scale-90"
          aria-label="Close installation prompt"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand Header */}
        <div className="flex gap-3 items-center">
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-2xl flex-shrink-0">
            🕌
          </div>
          <div>
            <h4 className="text-xs font-extrabold font-serif text-[#D4AF37] leading-tight">
              Masjid-E-Firdouse App
            </h4>
            <p className="text-[9px] text-white/70 uppercase tracking-widest font-bold mt-0.5">
              Add to Home Screen
            </p>
          </div>
        </div>

        {/* Promo Message */}
        <p className="text-[10px] leading-relaxed text-white/90 font-medium">
          Install the digital timings portal on your home screen for quick offline access to prayer schedules, hadiths, and classes!
        </p>

        {/* Action Buttons */}
        <div className="flex gap-2 text-[10px] font-extrabold pt-1">
          <button
            onClick={handleDismissClick}
            className="flex-1 bg-white/10 hover:bg-white/20 py-2.5 rounded-xl border border-white/10 transition-colors active:scale-95 text-center"
            style={{ minHeight: '36px' }}
          >
            Later
          </button>
          
          <button
            onClick={handleInstallClick}
            className="flex-1 bg-[#D4AF37] hover:bg-[#C29E30] text-[#0F5132] py-2.5 rounded-xl transition-colors active:scale-95 text-center flex items-center justify-center gap-1.5"
            style={{ minHeight: '36px' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install Now</span>
          </button>
        </div>

      </div>

      <style>{`
        .animate-slide-up {
          animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes slideUp {
          from {
            transform: translateY(100px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
