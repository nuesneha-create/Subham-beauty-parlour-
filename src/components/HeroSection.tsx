import { useState } from 'react';
import { ArrowRight, MessageSquareText, Phone, MapPin, Instagram, MessageCircle } from 'lucide-react';
import { PARLOUR_INFO, SERVICES, buildWhatsAppUrl } from '../data/catalog.ts';
import { HERO_STUDIO_IMAGE } from '../data/galleryMedia.ts';

interface HeroSectionProps {
  onBookNow: () => void;
  onOpenChat: () => void;
}

export function HeroSection({ onBookNow, onOpenChat }: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <section id="top" className="pt-8 sm:pt-12 pb-10 sm:pb-14">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2 lg:py-6">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#9A7B4F] tracking-wide mb-4">
                {PARLOUR_INFO.addressLine1} · Omalur, 636455
              </p>

              <h1 className="font-display text-[2.45rem] sm:text-[3.3rem] lg:text-[3.75rem] font-semibold leading-[1.08] tracking-tight text-[#1C1917] mb-5">
                Bridal Artistry, Botanical Skin Care &amp; Timeless Hair Craft
              </h1>

              <p className="text-base sm:text-[17px] leading-relaxed text-[#57534E] max-w-xl mb-8">
                Thoughtful beauty rituals tailored for South Indian brides and everyday self-care in Omalur. Book your slot online, explore transparent pricing, and earn automatic rewards on every visit with our 8-stamp digital loyalty card.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onBookNow}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B214A]"
                >
                  <span>Book Appointment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#1C1917] bg-white border border-[#D6CFC5] hover:border-[#6B214A] hover:text-[#6B214A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B214A]"
                >
                  <MessageSquareText className="w-4 h-4" />
                  <span>Ask AI Beauty Advisor</span>
                </button>
              </div>
            </div>

            {/* Quiet direct contact line */}
            <div className="mt-10 pt-6 border-t border-[#E4DFD7] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#57534E]">
              <a
                href={`tel:${PARLOUR_INFO.phone}`}
                className="inline-flex items-center gap-2 font-medium text-[#1C1917] hover:text-[#6B214A] transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#9A7B4F]" />
                <span>{PARLOUR_INFO.phoneFormatted}</span>
              </a>
              <span aria-hidden="true" className="text-[#C7BEB2]">·</span>
              <a
                href={buildWhatsAppUrl(
                  PARLOUR_INFO.whatsappNumber,
                  'Vanakkam Subham Beauty! I would like to book an appointment.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#15803D] hover:underline transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </a>
              <span aria-hidden="true" className="text-[#C7BEB2]">·</span>
              <a
                href={PARLOUR_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#6B214A] transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#6B214A] shrink-0" />
                <span>@{PARLOUR_INFO.instagramHandle}</span>
              </a>
              <span aria-hidden="true" className="text-[#C7BEB2]">·</span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#9A7B4F] shrink-0" />
                <span>{PARLOUR_INFO.addressLine2}</span>
              </span>
            </div>
          </div>

          {/* Right Studio Media Column */}
          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] w-full overflow-hidden rounded-xl border border-[#E4DFD7] bg-[#F2EFEA]">
              {!imageError ? (
                <img
                  src={HERO_STUDIO_IMAGE}
                  alt="Subham Beauty Parlour interior in Omalur with arched brass mirrors and travertine counters"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F2EFEA] to-[#E6DFD5]">
                  <p className="font-display text-3xl font-semibold text-[#1C1917]">
                    {PARLOUR_INFO.name}
                  </p>
                  <p className="text-sm text-[#57534E] mt-2">{PARLOUR_INFO.fullAddress}</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-6 py-5">
                <p className="text-xs font-medium text-[#F5EFE6]/90">
                  Private Bridal Suite · Skin &amp; Hair Studio
                </p>
                <p className="font-display text-xl sm:text-2xl font-medium text-white mt-0.5">
                  {PARLOUR_INFO.hours}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column studio strip below hero split */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-[#E4DFD7] divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD7]">
          <div className="py-5 sm:px-5 first:sm:pl-0">
            <p className="text-xs font-medium text-[#9A7B4F]">01. Curated Menu</p>
            <p className="mt-1 text-base font-semibold text-[#1C1917] tabular-nums">
              {SERVICES.length} Signature Services
            </p>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Bridal HD makeup, facials, hair &amp; mehndi
            </p>
          </div>
          <div className="py-5 sm:px-5">
            <p className="text-xs font-medium text-[#9A7B4F]">02. Digital Stamp Card</p>
            <p className="mt-1 text-base font-semibold text-[#1C1917] tabular-nums">
              10% to 15% Loyalty Off
            </p>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Plus a Free Herbal Facial on Stamp 8
            </p>
          </div>
          <div className="py-5 sm:px-5">
            <p className="text-xs font-medium text-[#9A7B4F]">03. Direct Support</p>
            <p className="mt-1 text-base font-semibold text-[#1C1917]">
              AI Beauty Advisor
            </p>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Personalized skin, hair &amp; booking guidance
            </p>
          </div>
          <div className="py-5 sm:px-5 last:sm:pr-0">
            <p className="text-xs font-medium text-[#9A7B4F]">04. Omalur Landmark</p>
            <p className="mt-1 text-base font-semibold text-[#1C1917]">
              Opp. Karur Vysya Bank
            </p>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Dharmapuri Main Road · 636455
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
