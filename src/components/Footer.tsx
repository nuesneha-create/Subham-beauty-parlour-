import { MapPin, Phone, Clock, Instagram, MessageCircle } from 'lucide-react';
import { PARLOUR_INFO, buildWhatsAppUrl } from '../data/catalog.ts';
import { BrandProfileAvatar } from './BrandProfileAvatar.tsx';
import { FooterMap } from './FooterMap.tsx';

interface FooterProps {
  onOpenReception: () => void;
}

export function Footer({ onOpenReception }: FooterProps) {
  return (
    <footer className="bg-[#1C1917] text-[#F2EFEA] py-12 sm:py-14">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-4">
              <BrandProfileAvatar size="lg" shape="frame" />
              <div>
                <p className="text-xs font-medium text-[#C8A97E]">
                  {PARLOUR_INFO.brandFull} · {PARLOUR_INFO.established}
                </p>
                <p className="font-display text-3xl font-semibold text-white">
                  {PARLOUR_INFO.name}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#D6CFC5] max-w-sm leading-relaxed">
              {PARLOUR_INFO.tagline}. Crafted with care for bridal celebrations, healthy skin rituals, and everyday confidence in Omalur.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="text-xs font-semibold text-[#C8A97E]">Visit &amp; Contact</p>
            <p className="flex items-start gap-2 text-[#E4DFD7]">
              <MapPin className="w-4 h-4 text-[#C8A97E] shrink-0 mt-0.5" />
              <span>{PARLOUR_INFO.fullAddress}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#C8A97E] shrink-0" />
              <a
                href={`tel:${PARLOUR_INFO.phone}`}
                className="text-white hover:underline underline-offset-4 tabular-nums font-medium"
              >
                {PARLOUR_INFO.phoneFormatted}
              </a>
            </p>
            <p className="flex items-center gap-2 text-[#D6CFC5]">
              <Clock className="w-4 h-4 text-[#C8A97E] shrink-0" />
              <span>{PARLOUR_INFO.hours}</span>
            </p>
            <p className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <a
                href={buildWhatsAppUrl(
                  PARLOUR_INFO.whatsappNumber,
                  'Vanakkam Subham Beauty! I would like to enquire about services and slots.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:underline underline-offset-4 font-medium"
              >
                WhatsApp: {PARLOUR_INFO.phoneFormatted}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Instagram className="w-4 h-4 text-[#C8A97E] shrink-0" />
              <a
                href={PARLOUR_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:underline underline-offset-4 font-medium"
              >
                @{PARLOUR_INFO.instagramHandle}
              </a>
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="text-xs font-semibold text-[#C8A97E]">Quick Links</p>
            <ul className="space-y-1.5 text-[#E4DFD7]">
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Services &amp; Price List
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-white transition-colors">
                  Studio Gallery
                </a>
              </li>
              <li>
                <a href="#loyalty" className="hover:text-white transition-colors">
                  8-Stamp Loyalty Card
                </a>
              </li>
              <li>
                <a href="#booking" className="hover:text-white transition-colors">
                  Online Booking
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenReception}
                  className="text-[#C8A97E] hover:text-white transition-colors cursor-pointer"
                >
                  Owner &amp; Staff Platform
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="py-8 border-b border-white/15">
          <FooterMap />
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#A8A29E]">
          <p>© {new Date().getFullYear()} {PARLOUR_INFO.name}, Omalur. All rights reserved.</p>
          <p className="tabular-nums">Direct Enquiries: {PARLOUR_INFO.phone}</p>
        </div>
      </div>
    </footer>
  );
}
