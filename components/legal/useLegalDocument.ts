'use client';

import { useEffect, useState } from 'react';
import {
  PRIVACY_SECTIONS,
  TERMS_SECTIONS,
  type LegalDocKind,
} from './legal-sections';

export function useLegalDocument(initialDoc: LegalDocKind) {
  const [activeDoc, setActiveDoc] = useState<LegalDocKind>(initialDoc);
  const [activeSection, setActiveSection] = useState('summary');

  const currentSections = activeDoc === 'privacy' ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      setActiveDoc(path.includes('terms') ? 'terms' : 'privacy');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 160;
      for (let i = currentSections.length - 1; i >= 0; i--) {
        const el = document.getElementById(currentSections[i].id);
        if (el && el.offsetTop <= scrollPosition) {
          setActiveSection(currentSections[i].id);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentSections, activeDoc]);

  const handleDocSwitch = (doc: LegalDocKind) => {
    if (doc === activeDoc) return;
    setActiveDoc(doc);
    setActiveSection('summary');
    const targetUrl = doc === 'privacy' ? '/privacy' : '/terms';
    window.history.pushState(null, '', targetUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return {
    activeDoc,
    activeSection,
    currentSections,
    handleDocSwitch,
  };
}
