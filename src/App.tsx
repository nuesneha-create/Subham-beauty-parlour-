/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { StudioProfileBoard } from './components/StudioProfileBoard.tsx';
import { ServicesSection } from './components/ServicesSection.tsx';
import { GallerySection } from './components/GallerySection.tsx';
import { LoyaltySection } from './components/LoyaltySection.tsx';
import { BookingSection } from './components/BookingSection.tsx';
import { NearbyOmalurSection } from './components/NearbyOmalurSection.tsx';
import { BeautyAdvisorChat } from './components/BeautyAdvisorChat.tsx';
import { OwnerStaffPlatformModal } from './components/OwnerStaffPlatformModal.tsx';
import { Footer } from './components/Footer.tsx';
import { normalizePhone } from './data/catalog.ts';
import type { BookingRecord, LoyaltyProfile } from './types.ts';

export default function App() {
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [phoneValue, setPhoneValue] = useState('');
  const [loyaltyProfile, setLoyaltyProfile] = useState<LoyaltyProfile | null>(null);
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [loyaltyError, setLoyaltyError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [receptionOpen, setReceptionOpen] = useState(false);
  const [ownerInitialView, setOwnerInitialView] = useState<'owner' | 'staff' | 'outreach'>('owner');
  const [bookingNotesPrefill, setBookingNotesPrefill] = useState('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [boardRefreshKey, setBoardRefreshKey] = useState(0);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);

    // Dynamic canonical & og:url resolution per SEO guidelines
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.content = canonicalUrl;

    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const scrollToBooking = useCallback(() => {
    const el = document.getElementById('booking');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const fetchLoyaltyProfile = useCallback(async (rawPhone: string, name?: string) => {
    const digits = normalizePhone(rawPhone);
    if (digits.length !== 10) {
      setLoyaltyError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoyaltyLoading(true);
    setLoyaltyError(null);
    try {
      const qs = name && name.trim() ? `?name=${encodeURIComponent(name.trim())}` : '';
      const res = await fetch(`/api/loyalty/${digits}${qs}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not retrieve loyalty card.');
      }
      setLoyaltyProfile(data.profile);
      setPhoneValue(digits);
    } catch (err) {
      setLoyaltyError(
        err instanceof Error ? err.message : 'Unable to check loyalty card.'
      );
    } finally {
      setLoyaltyLoading(false);
    }
  }, []);

  useEffect(() => {
    const digits = normalizePhone(phoneValue);
    if (digits.length === 10 && loyaltyProfile?.phone !== digits) {
      void fetchLoyaltyProfile(digits);
    } else if (digits.length < 10 && loyaltyProfile !== null) {
      setLoyaltyProfile(null);
    }
  }, [phoneValue, loyaltyProfile, fetchLoyaltyProfile]);

  const handleToggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleBookLook = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev : [...prev, serviceId]
    );
    scrollToBooking();
  };

  const handleSelectRecommendedService = (serviceId: string, note?: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev : [...prev, serviceId]
    );
    if (note) {
      setBookingNotesPrefill(note);
    }
    setChatOpen(false);
    scrollToBooking();
  };

  const handleBookingCompleted = (
    _booking: BookingRecord,
    updatedLoyalty: LoyaltyProfile
  ) => {
    setLoyaltyProfile(updatedLoyalty);
    setPhoneValue(updatedLoyalty.phone);
    setSelectedServiceIds([]);
    setBookingNotesPrefill('');
    setBoardRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1917]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        selectedCount={selectedServiceIds.length}
        onBookClick={scrollToBooking}
      />

      <main className="flex-1">
        <HeroSection
          onBookNow={scrollToBooking}
          onOpenChat={() => setChatOpen(true)}
        />

        <StudioProfileBoard
          refreshKey={boardRefreshKey}
          onOpenOwnerPlatform={() => {
            setOwnerInitialView('owner');
            setReceptionOpen(true);
          }}
          onBookNow={scrollToBooking}
          onOpenChat={() => setChatOpen(true)}
        />

        <ServicesSection
          selectedServiceIds={selectedServiceIds}
          onToggleService={handleToggleService}
          onProceedToBooking={scrollToBooking}
          activeLoyaltyDiscountPercent={loyaltyProfile?.tier.discountPercent ?? 0}
        />

        <GallerySection onBookLook={handleBookLook} />

        <LoyaltySection
          profile={loyaltyProfile}
          phoneInput={phoneValue}
          onPhoneLookup={fetchLoyaltyProfile}
          isLoading={loyaltyLoading}
          error={loyaltyError}
          onBookNextStamp={scrollToBooking}
          onOpenReception={() => {
            setOwnerInitialView('owner');
            setReceptionOpen(true);
          }}
        />

        <BookingSection
          selectedServiceIds={selectedServiceIds}
          onToggleService={handleToggleService}
          phoneValue={phoneValue}
          onPhoneChange={setPhoneValue}
          loyaltyProfile={loyaltyProfile}
          bookingNotesPrefill={bookingNotesPrefill}
          onBookingCompleted={handleBookingCompleted}
        />

        <NearbyOmalurSection
          onBookVisit={scrollToBooking}
          onOpenOutreach={() => {
            setOwnerInitialView('outreach');
            setReceptionOpen(true);
          }}
        />
      </main>

      <Footer
        onOpenReception={() => {
          setOwnerInitialView('owner');
          setReceptionOpen(true);
        }}
      />

      <BeautyAdvisorChat
        isOpen={chatOpen}
        onToggle={setChatOpen}
        customerPhone={phoneValue}
        onSelectRecommendedService={handleSelectRecommendedService}
      />

      <OwnerStaffPlatformModal
        isOpen={receptionOpen}
        initialView={ownerInitialView}
        onClose={() => setReceptionOpen(false)}
        onStampUpdated={(updated) => {
          if (normalizePhone(phoneValue) === updated.phone) {
            setLoyaltyProfile(updated);
          }
          setBoardRefreshKey((prev) => prev + 1);
        }}
        onDataChanged={() => setBoardRefreshKey((prev) => prev + 1)}
      />
    </div>
  );
}
