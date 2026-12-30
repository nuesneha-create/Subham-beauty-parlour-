import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarCheck2,
  Instagram,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  PARLOUR_INFO,
  SERVICES,
  STAFF_MEMBERS,
  buildWhatsAppUrl,
} from '../data/catalog.ts';
import { BrandProfileAvatar } from './BrandProfileAvatar.tsx';

interface StudioOverviewMetrics {
  totalBookings: number;
  confirmedCount: number;
  completedCount: number;
  preBookingCount: number;
  totalLoyaltyMembers: number;
}

interface StudioProfileBoardProps {
  refreshKey: number;
  onOpenOwnerPlatform: () => void;
  onBookNow: () => void;
  onOpenChat: () => void;
}

export function StudioProfileBoard({
  refreshKey,
  onOpenOwnerPlatform,
  onBookNow,
  onOpenChat,
}: StudioProfileBoardProps) {
  const [metrics, setMetrics] = useState<StudioOverviewMetrics | null>(null);

  useEffect(() => {
    let active = true;
    const loadMetrics = async () => {
      try {
        const res = await fetch('/api/owner/overview');
        if (!res.ok) return;
        const data = await res.json();
        if (active && data.summary) {
          setMetrics({
            totalBookings: data.summary.totalBookings ?? 0,
            confirmedCount: data.summary.confirmedCount ?? 0,
            completedCount: data.summary.completedCount ?? 0,
            preBookingCount: data.summary.preBookingCount ?? 0,
            totalLoyaltyMembers: data.summary.totalLoyaltyMembers ?? 0,
          });
        }
      } catch {
        // Keep board clean even if overview endpoint is temporarily unreachable
      }
    };
    void loadMetrics();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <section
      aria-label="Subham Beauty Studio Profile and Operations Board"
      className="py-12 sm:py-16 border-b border-[#E4DFD7] bg-[#F5F2EC]/65"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="rounded-2xl bg-white border border-[#E4DFD7] overflow-hidden shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Identity & Official Profile Display */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#1C1917] text-[#F2EFEA] flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <BrandProfileAvatar size="lg" shape="circle" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#C8A97E]">
                      {PARLOUR_INFO.brandFull} · {PARLOUR_INFO.established}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white leading-tight">
                      {PARLOUR_INFO.name}
                    </h2>
                    <p className="text-xs text-[#D6CFC5] mt-0.5">
                      Beauty Parlour &amp; Bridal Studio · Omalur
                    </p>
                  </div>
                </div>

                {/* Framed Crest Card */}
                <BrandProfileAvatar
                  size="board"
                  shape="frame"
                  className="border-[#C8A97E]/40"
                />
              </div>

              <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-[#D6CFC5]">
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#C8A97E] shrink-0 mt-0.5" />
                  <span>{PARLOUR_INFO.fullAddress}</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                  <a
                    href={`tel:${PARLOUR_INFO.phone}`}
                    className="inline-flex items-center gap-1.5 text-white hover:text-[#C8A97E] font-medium tabular-nums transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C8A97E]" />
                    <span>{PARLOUR_INFO.phoneFormatted}</span>
                  </a>
                  <a
                    href={PARLOUR_INFO.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-white hover:text-[#C8A97E] font-medium transition-colors"
                  >
                    <Instagram className="w-3.5 h-3.5 text-[#C8A97E]" />
                    <span>@{PARLOUR_INFO.instagramHandle}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right Studio Dashboard ("Diskboard") */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-7">
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E4DFD7]">
                  <div>
                    <p className="text-xs font-medium text-[#9A7B4F]">
                      Studio Profile &amp; Reception Board
                    </p>
                    <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-0.5">
                      Live Parlour Desk Overview
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenOwnerPlatform}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Open Owner &amp; Staff Desk</span>
                  </button>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7]">
                    <p className="text-xs text-[#57534E]">Menu Catalog</p>
                    <p className="mt-1 text-2xl font-semibold text-[#1C1917] tabular-nums">
                      {SERVICES.length}
                    </p>
                    <p className="text-[11px] text-[#57534E] mt-0.5">
                      Signature treatments
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7]">
                    <p className="text-xs text-[#57534E]">Upcoming Slots</p>
                    <p className="mt-1 text-2xl font-semibold text-[#6B214A] tabular-nums">
                      {metrics ? metrics.confirmedCount : '—'}
                    </p>
                    <p className="text-[11px] text-[#57534E] mt-0.5 tabular-nums">
                      {metrics ? `${metrics.completedCount} completed` : 'Syncing desk'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7]">
                    <p className="text-xs text-[#57534E]">Loyalty Cards</p>
                    <p className="mt-1 text-2xl font-semibold text-[#1C1917] tabular-nums">
                      {metrics ? metrics.totalLoyaltyMembers : '—'}
                    </p>
                    <p className="text-[11px] text-[#57534E] mt-0.5">
                      8-stamp digital pass
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7]">
                    <p className="text-xs text-[#57534E]">UPI &amp; Counter</p>
                    <p className="mt-1 text-2xl font-semibold text-[#166534] tabular-nums">
                      {metrics ? metrics.preBookingCount : '—'}
                    </p>
                    <p className="text-[11px] text-[#57534E] mt-0.5 truncate">
                      {PARLOUR_INFO.upiId}
                    </p>
                  </div>
                </div>

                {/* Specialist Team & Desk Capabilities */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-[#E4DFD7] bg-white space-y-2.5">
                    <p className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#9A7B4F]" />
                      <span>Specialist Studio Team</span>
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#57534E]">
                      {STAFF_MEMBERS.map((member) => (
                        <li key={member} className="truncate">
                          {member}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E4DFD7] bg-white space-y-2.5">
                    <p className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#9A7B4F]" />
                      <span>Studio Hours &amp; Payment Modes</span>
                    </p>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {PARLOUR_INFO.hours}. {PARLOUR_INFO.mondayNote}.
                    </p>
                    <p className="text-xs text-[#1C1917] font-medium">
                      Pre-booking UPI (Full or 30% Advance) &amp; Pay After Visit supported.
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Studio Actions Row */}
              <div className="pt-5 border-t border-[#E4DFD7] flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBookNow}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1C1917] hover:bg-[#332E2A] rounded-lg transition-colors cursor-pointer"
                >
                  <CalendarCheck2 className="w-3.5 h-3.5" />
                  <span>Reserve Appointment</span>
                </button>

                <a
                  href={buildWhatsAppUrl(
                    PARLOUR_INFO.whatsappNumber,
                    'Vanakkam Subham Beauty! Reaching out from your Studio Profile Desk.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] hover:bg-[#DCFCE7] rounded-lg transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Parlour</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#1C1917] bg-[#FAF9F7] border border-[#D6CFC5] hover:border-[#6B214A] hover:text-[#6B214A] rounded-lg transition-colors cursor-pointer"
                >
                  <MessageSquareText className="w-3.5 h-3.5" />
                  <span>AI Beauty Advisor</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
