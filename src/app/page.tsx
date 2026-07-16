'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// Dynamically load browser-only components with SSR disabled to prevent GSAP/DOM resolution crashes on Server
const EntranceScreen = dynamic(() => import('../components/EntranceScreen'), { ssr: false });
const Dashboard = dynamic(() => import('../components/Dashboard'), { ssr: false });
const PwaInstallHandler = dynamic(() => import('../components/PwaInstallHandler'), { ssr: false });

export default function Home() {
  const [hasEntered, setHasEntered] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sessionEntered = sessionStorage.getItem('hasEntered');
      if (sessionEntered === 'true') {
        setHasEntered(true);
      } else {
        setHasEntered(false);
      }
    }
  }, []);

  const handleEnter = () => {
    sessionStorage.setItem('hasEntered', 'true');
    setHasEntered(true);
  };

  const handleBack = () => {
    sessionStorage.removeItem('hasEntered');
    setHasEntered(false);
  };

  // Safe fallback shell to show while resolving client session state
  if (hasEntered === null) {
    return <div className="min-h-screen bg-[#F8F6F1]" />;
  }

  return (
    <>
      {!hasEntered ? (
        <EntranceScreen onEnter={handleEnter} />
      ) : (
        <Dashboard onBack={handleBack} />
      )}
      <PwaInstallHandler />
    </>
  );
}
