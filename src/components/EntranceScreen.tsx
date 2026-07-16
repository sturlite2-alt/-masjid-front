'use client';

import React, { useRef, useEffect } from 'react';
import gsap from 'gsap';

interface EntranceScreenProps {
  onEnter: () => void;
}

export default function EntranceScreen({ onEnter }: EntranceScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const centerVoidRef = useRef<HTMLButtonElement>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);
  const lightRaysRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Soft float animation for the center texts on load
    gsap.fromTo(
      textContainerRef.current,
      { opacity: 0, y: 15 },
      { opacity: 1, y: 0, duration: 1.5, ease: 'power2.out' }
    );
  }, []);

  const handleEnterClick = () => {
    const tl = gsap.timeline({
      onComplete: () => {
        onEnter();
      },
    });

    // 2.5 Seconds immersive, high-performance sequence
    // Using GPU accelerated properties only: scale, opacity, rotation, translate
    tl.to(textContainerRef.current, {
      opacity: 0,
      scale: 0.9,
      duration: 0.5,
      ease: 'power2.inOut',
    })
      .to(
        backgroundRef.current,
        {
          scale: 1.15,
          duration: 2.2,
          ease: 'power3.inOut',
        },
        0
      )
      .to(
        centerVoidRef.current,
        {
          scale: 25, // Scale the black void center to cover the entire screen
          duration: 2.2,
          ease: 'power3.in',
        },
        0
      )
      .to(
        lightRaysRef.current,
        {
          opacity: 0.6,
          scale: 2.5,
          rotation: 45,
          duration: 2.0,
          ease: 'power2.out',
        },
        0.3
      )
      .to(
        containerRef.current,
        {
          opacity: 0,
          duration: 0.5,
          ease: 'power1.inOut',
        },
        2.0
      );
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 overflow-hidden bg-black select-none"
      style={{ touchAction: 'manipulation' }}
    >
      {/* Inject styling for precise alignment across varying screen aspect ratios */}
      <style>{`
        .entrance-btn-aligned {
          position: absolute !important;
          left: 50% !important;
          transform: translate(-50%, -50%) !important;
          top: 58% !important; /* Default for mobile/portrait screen ratios */
        }
        @media (min-aspect-ratio: 1/1) {
          .entrance-btn-aligned {
            top: calc(50% + 8vw) !important; /* Adjust for desktop/landscape crop scaling */
          }
        }
      `}</style>

      {/* Fixed marble structure background */}
      <div
        ref={backgroundRef}
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform will-change-transform"
        style={{
          backgroundImage: "url('/images/mosque_marble_arch.png')",
        }}
      />

      {/* Ambient soft glow overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/80 pointer-events-none" />

      {/* Interactive center black opening (void) */}
      <button
        ref={centerVoidRef}
        onClick={handleEnterClick}
        className="entrance-btn-aligned w-64 h-64 md:w-80 md:h-80 rounded-full bg-black flex flex-col justify-center items-center cursor-pointer border border-[#D4AF37]/30 shadow-[0_0_50px_rgba(0,0,0,0.9)] hover:border-[#D4AF37] focus:outline-none transition-colors duration-500 will-change-transform active:scale-95"
        style={{ minWidth: '256px', minHeight: '256px' }} // Ensure massive touch target (>44px)
        aria-label="Click Here to Enter Website / داخل ہونے کے لیے یہاں کلک کریں / ప్రవేశించడానికి ఇక్కడ క్లిక్ చేయండి"
      >
        {/* Multilingual Invitation Texts */}
        <div
          ref={textContainerRef}
          className="flex flex-col gap-3 text-center px-4 will-change-transform"
        >
          {/* Urdu */}
          <span
            dir="rtl"
            className="text-2xl md:text-3xl font-bold text-[#D4AF37] filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-wide"
            style={{ fontFamily: 'Georgia, serif' }}
          >
            داخل ہونے کے لیے یہاں کلک کریں
          </span>
          
          {/* Telugu */}
          <span
            className="text-sm md:text-base font-semibold text-[#F8F6F1] filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] leading-relaxed"
          >
            ప్రవేశించడానికి ఇక్కడ క్లిక్ చేయండి
          </span>

          {/* English */}
          <span
            className="text-xs uppercase tracking-[0.25em] font-medium text-white/90 filter drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]"
          >
            Click Here To Enter
          </span>
        </div>
      </button>

      {/* Secret soft light rays that display during the transition */}
      <div
        ref={lightRaysRef}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.2)_0%,rgba(0,0,0,0)_70%)] opacity-0 pointer-events-none mix-blend-screen will-change-transform"
      />
    </div>
  );
}
