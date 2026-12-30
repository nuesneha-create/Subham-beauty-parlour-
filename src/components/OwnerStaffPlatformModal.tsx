import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  IndianRupee,
  Megaphone,
  MessageCircle,
  Search,
  Stamp,
  UserCheck,
  X,
} from 'lucide-react';
import {
  PARLOUR_INFO,
  STAFF_MEMBERS,
  buildWhatsAppUrl,
  formatINR,
  normalizePhone,
} from '../data/catalog.ts';
import { BrandProfileAvatar } from './BrandProfileAvatar.tsx';
import type {
  BookingRecord,
  LoyaltyProfile,
  PaymentMethod,
} from '../types.ts';

interface OwnerSummary {
  totalBookings: number;
  confirmedCount: number;
  completedCount: number;
  totalRevenueBooked: number;
  totalCollected: number;
  totalPending: number;
  preBookingCount: number;
  totalLoyaltyMembers: number;
}

interface OutreachKit {
  whatsappMessage: string;
  instagramCaption: string;
  googlePostTitle: string;
  googlePostBody: string;
}

interface OwnerStaffPlatformModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStampUpdated: (profile: LoyaltyProfile) => void;
  onDataChanged?: () => void;
  initialView?: 'owner' | 'staff' | 'outreach';
}

const OMALUR_TARGET_AREAS = [
  'Omalur Town & Bus Stand',
  'Dharmapuri Main Road & KVB',
  'Karuppur & Engineering Colleges',
  'Kamalapuram & Airport Road',
  'Tharamangalam',
  'Deevattipatti',
  'Kadayampatti',
  'Mecheri',
];

const CAMPAIGN_OFFERS = [
  'Special Offers: ₹50 Eyebrow, ₹300 Haircut & ₹550 Manicure',
  'Korean Glass Skin & HydraFacial Launch in Omalur',
  'Bridal Makeup, Nail Extensions & Mehndi Wedding Packages',
  '8-Stamp Digital Loyalty Card (10%–15% Off + Free Facial)',
  'Hair Colouring (Black, Brown, Burgundy) & Butterfly Cut',
];

export function OwnerStaffPlatformModal({
  isOpen,
  onClose,
  onStampUpdated,
  onDataChanged,
  initialView = 'owner',
}: OwnerStaffPlatformModalProps) {
  const [roleView, setRoleView] = useState<'owner' | 'staff' | 'outreach'>(initialView);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loyaltyMembers, setLoyaltyMembers] = useState<LoyaltyProfile[]>([]);
  const [summary, setSummary] = useState<OwnerSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingRecord['status']>('all');
  const [paymentFilter, setPaymentFilter] = useState<
    'all' | 'pre_booking' | 'after_visit' | 'pending'
  >('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');

  const [collectMethodById, setCollectMethodById] = useState<
    Record<string, PaymentMethod>
  >({});

  // Walk-in stamp form
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInName, setWalkInName] = useState('');
  const [walkInNote, setWalkInNote] = useState('In-parlour visit');
  const [stampFeedback, setStampFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Nearby Omalur outreach state
  const [targetArea, setTargetArea] = useState(OMALUR_TARGET_AREAS[0]);
  const [campaignType, setCampaignType] = useState(CAMPAIGN_OFFERS[0]);
  const [outreachLanguage, setOutreachLanguage] = useState<'English' | 'Tanglish' | 'Tamil'>('Tanglish');
  const [outreachLoading, setOutreachLoading] = useState(false);
  const [outreachKit, setOutreachKit] = useState<OutreachKit | null>(null);
  const [outreachError, setOutreachError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/owner/overview');
      const data = await res.json();
      if (res.ok) {
        setBookings(data.bookings || []);
        setLoyaltyMembers(data.loyaltyMembers || []);
        setSummary(data.summary || null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setRoleView(initialView);
      void loadOverview();
    }
  }, [isOpen, initialView]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (paymentFilter === 'pre_booking' && b.paymentOption !== 'pre_booking')
        return false;
      if (paymentFilter === 'after_visit' && b.paymentOption !== 'after_visit')
        return false;
      if (
        paymentFilter === 'pending' &&
        (b.paymentStatus === 'paid' || b.status === 'cancelled')
      )
        return false;
      if (staffFilter !== 'all' && (b.assignedStaff || '') !== staffFilter)
        return false;

      if (q) {
        const hay = `${b.code} ${b.customerName} ${b.phone} ${b.serviceNames.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, searchQuery, statusFilter, paymentFilter, staffFilter]);

  if (!isOpen) return null;

  const patchBooking = async (
    id: string,
    payload: Partial<
      Pick<
        BookingRecord,
        'status' | 'paymentStatus' | 'paymentMethod' | 'amountPaid' | 'assignedStaff'
      >
    >
  ) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await loadOverview();
      onDataChanged?.();
    }
  };

  const handleMarkPaid = async (bk: BookingRecord) => {
    const method = collectMethodById[bk.id] || bk.paymentMethod || 'upi';
    await patchBooking(bk.id, {
      paymentStatus: 'paid',
      paymentMethod: method,
      amountPaid: bk.finalTotal,
    });
  };

  const handleWalkInStamp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStampFeedback(null);

    if (normalizePhone(walkInPhone).length !== 10) {
      setError('Enter a valid 10-digit customer mobile number.');
      return;
    }

    const res = await fetch('/api/loyalty/stamp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: walkInPhone,
        name: walkInName,
        note: walkInNote,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not award stamp.');
      return;
    }

    onStampUpdated(data.profile);
    setStampFeedback(
      `Stamp added for ${data.profile.name} (${data.profile.stamps}/8 stamps · ${data.profile.tier.name}).`
    );
    setWalkInPhone('');
    setWalkInName('');
    void loadOverview();
  };

  const buildCustomerWhatsAppMessage = (bk: BookingRecord) => {
    const balance = Math.max(0, bk.finalTotal - bk.amountPaid);
    const paymentLine =
      bk.paymentStatus === 'paid'
        ? `Payment Status: Fully Paid (${formatINR(bk.finalTotal)})`
        : bk.paymentStatus === 'advance_paid'
        ? `Advance Paid: ${formatINR(bk.amountPaid)} · Balance Due at Parlour: ${formatINR(balance)}`
        : `Payment Due After Visit: ${formatINR(bk.finalTotal)}`;

    return `Vanakkam ${bk.customerName}! This is Subham Beauty (${PARLOUR_INFO.addressLine1}, Omalur).\nBooking ${bk.code} for ${bk.serviceNames.join(', ')} on ${bk.date} at ${bk.timeSlot}.\n${paymentLine}${bk.assignedStaff ? `\nBeautician: ${bk.assignedStaff}` : ''}\nFor any queries, reply here or call ${PARLOUR_INFO.phone}.`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Subham Beauty Owner and Staff Platform"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF9F7] rounded-xl border border-[#E4DFD7] max-w-5xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Platform Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4DFD7]">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandProfileAvatar size="md" shape="circle" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#9A7B4F] truncate">
                {PARLOUR_INFO.name} · UPI {PARLOUR_INFO.upiId} · @{PARLOUR_INFO.instagramHandle}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-tight">
                Owner &amp; Staff Platform
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center gap-1 p-1 bg-white rounded-lg border border-[#E4DFD7]">
              <button
                type="button"
                onClick={() => setRoleView('owner')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  roleView === 'owner'
                    ? 'bg-[#6B214A] text-white'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Owner View
              </button>
              <button
                type="button"
                onClick={() => setRoleView('staff')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  roleView === 'staff'
                    ? 'bg-[#6B214A] text-white'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Staff Desk
              </button>
              <button
                type="button"
                onClick={() => setRoleView('outreach')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  roleView === 'outreach'
                    ? 'bg-[#6B214A] text-white'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Omalur Outreach</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Owner and Staff platform"
              className="p-2 rounded-lg bg-white border border-[#E4DFD7] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {roleView === 'outreach' ? (
          <div className="space-y-5">
            <div className="p-5 rounded-xl bg-white border border-[#E4DFD7] space-y-4">
              <div>
                <p className="text-xs font-medium text-[#9A7B4F]">
                  Local Customer Targeting · Omalur &amp; Surrounding Towns
                </p>
                <h4 className="font-display text-2xl font-semibold text-[#1C1917] mt-0.5">
                  Invite Nearby People to Our Website &amp; Studio
                </h4>
                <p className="text-xs text-[#57534E] mt-1">
                  Generate localized WhatsApp status/broadcast invites, Instagram Reel captions, and Google Business posts linking straight to your website and Omalur studio.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                    Target Nearby Area
                  </label>
                  <select
                    value={targetArea}
                    onChange={(e) => setTargetArea(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg"
                  >
                    {OMALUR_TARGET_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                    Offer or Treatment Highlight
                  </label>
                  <select
                    value={campaignType}
                    onChange={(e) => setCampaignType(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg"
                  >
                    {CAMPAIGN_OFFERS.map((offer) => (
                      <option key={offer} value={offer}>
                        {offer}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                    Message Language
                  </label>
                  <div className="inline-flex w-full p-1 bg-[#FAF9F7] rounded-lg border border-[#D6CFC5]">
                    {(['Tanglish', 'Tamil', 'English'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setOutreachLanguage(lang)}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          outreachLanguage === lang
                            ? 'bg-[#1C1917] text-white'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={outreachLoading}
                  onClick={async () => {
                    setOutreachLoading(true);
                    setOutreachError(null);
                    try {
                      const res = await fetch('/api/outreach/generate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          targetArea,
                          campaignType,
                          language: outreachLanguage,
                          websiteUrl: window.location.origin,
                        }),
                      });
                      const data = await res.json();
                      if (!res.ok) throw new Error(data.error || 'Could not generate outreach kit.');
                      setOutreachKit(data);
                    } catch (err) {
                      setOutreachError(
                        err instanceof Error ? err.message : 'Unable to generate campaign right now.'
                      );
                    } finally {
                      setOutreachLoading(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>
                    {outreachLoading ? 'Creating Omalur Campaign...' : 'Generate Omalur Outreach Kit'}
                  </span>
                </button>

                {outreachError && (
                  <span className="text-xs font-medium text-[#991B1B]">{outreachError}</span>
                )}
              </div>
            </div>

            {outreachKit && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7] flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#15803D]">
                      WhatsApp Broadcast &amp; Status Invite
                    </p>
                    <p className="text-xs leading-relaxed text-[#1C1917] whitespace-pre-line">
                      {outreachKit.whatsappMessage}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E4DFD7]">
                    <a
                      href={buildWhatsAppUrl('', outreachKit.whatsappMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send in WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(outreachKit.whatsappMessage);
                        setCopiedField('wa');
                        setTimeout(() => setCopiedField(null), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg cursor-pointer"
                    >
                      {copiedField === 'wa' ? <Check className="w-3 h-3 text-[#166534]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'wa' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7] flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#6B214A]">
                      Instagram Local Reel / Post Caption
                    </p>
                    <p className="text-xs leading-relaxed text-[#1C1917] whitespace-pre-line">
                      {outreachKit.instagramCaption}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#E4DFD7]">
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(outreachKit.instagramCaption);
                        setCopiedField('ig');
                        setTimeout(() => setCopiedField(null), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg cursor-pointer"
                    >
                      {copiedField === 'ig' ? <Check className="w-3 h-3 text-[#166534]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'ig' ? 'Copied Caption' : 'Copy Caption'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7] flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#9A7B4F]">
                      Google Maps / Business Local Offer Post
                    </p>
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {outreachKit.googlePostTitle}
                    </p>
                    <p className="text-xs leading-relaxed text-[#57534E] whitespace-pre-line">
                      {outreachKit.googlePostBody}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#E4DFD7]">
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(
                          `${outreachKit.googlePostTitle}\n\n${outreachKit.googlePostBody}`
                        );
                        setCopiedField('gbp');
                        setTimeout(() => setCopiedField(null), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg cursor-pointer"
                    >
                      {copiedField === 'gbp' ? <Check className="w-3 h-3 text-[#166534]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'gbp' ? 'Copied Post' : 'Copy Google Post'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>

        {/* Owner Revenue & Payment Summary */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl bg-white border border-[#E4DFD7]">
              <p className="text-xs text-[#57534E]">Total Bookings</p>
              <p className="mt-1 text-2xl font-semibold text-[#1C1917] tabular-nums">
                {summary.totalBookings}
              </p>
              <p className="text-[11px] text-[#57534E] mt-0.5 tabular-nums">
                {summary.confirmedCount} upcoming · {summary.completedCount} completed
              </p>
            </div>

            {roleView === 'owner' ? (
              <>
                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7]">
                  <p className="text-xs text-[#57534E]">Collected Payments</p>
                  <p className="mt-1 text-2xl font-semibold text-[#166534] tabular-nums">
                    {formatINR(summary.totalCollected)}
                  </p>
                  <p className="text-[11px] text-[#57534E] mt-0.5 tabular-nums">
                    {summary.preBookingCount} pre-booked online
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7]">
                  <p className="text-xs text-[#57534E]">Pending After-Visit</p>
                  <p className="mt-1 text-2xl font-semibold text-[#6B214A] tabular-nums">
                    {formatINR(summary.totalPending)}
                  </p>
                  <p className="text-[11px] text-[#57534E] mt-0.5">
                    To collect at parlour counter
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7]">
                  <p className="text-xs text-[#57534E]">Total Booked Value</p>
                  <p className="mt-1 text-2xl font-semibold text-[#1C1917] tabular-nums">
                    {formatINR(summary.totalRevenueBooked)}
                  </p>
                  <p className="text-[11px] text-[#57534E] mt-0.5 tabular-nums">
                    {summary.totalLoyaltyMembers} loyalty members
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7]">
                  <p className="text-xs text-[#57534E]">Balance Due Today</p>
                  <p className="mt-1 text-2xl font-semibold text-[#6B214A] tabular-nums">
                    {formatINR(summary.totalPending)}
                  </p>
                  <p className="text-[11px] text-[#57534E] mt-0.5">
                    Collect on service completion
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7]">
                  <p className="text-xs text-[#57534E]">WhatsApp Desk</p>
                  <a
                    href={buildWhatsAppUrl(
                      PARLOUR_INFO.whatsappNumber,
                      'Subham Beauty Staff Desk connected.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline tabular-nums"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{PARLOUR_INFO.phoneFormatted}</span>
                  </a>
                  <p className="text-[11px] text-[#57534E] mt-0.5">
                    1-click client reminders active
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#E4DFD7]">
                  <p className="text-xs text-[#57534E]">Loyalty Cards</p>
                  <p className="mt-1 text-2xl font-semibold text-[#1C1917] tabular-nums">
                    {summary.totalLoyaltyMembers}
                  </p>
                  <p className="text-[11px] text-[#57534E] mt-0.5">
                    Tracked automatically by mobile
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-xl bg-white border border-[#E4DFD7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone or SB-code"
              className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg focus:outline-none focus:border-[#6B214A]"
            />
          </div>

          <select
            aria-label="Filter by appointment status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | BookingRecord['status'])
            }
            className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg"
          >
            <option value="all">All Booking Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            aria-label="Filter by payment option"
            value={paymentFilter}
            onChange={(e) =>
              setPaymentFilter(
                e.target.value as 'all' | 'pre_booking' | 'after_visit' | 'pending'
              )
            }
            className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg"
          >
            <option value="all">All Payment Types</option>
            <option value="pre_booking">Pre-Booking Paid / Advance</option>
            <option value="after_visit">Pay After Visit</option>
            <option value="pending">Balance Due Only</option>
          </select>

          <select
            aria-label="Filter by assigned staff"
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg"
          >
            <option value="all">All Staff Members</option>
            {STAFF_MEMBERS.map((staff) => (
              <option key={staff} value={staff}>
                {staff}
              </option>
            ))}
          </select>
        </div>

        {/* Bookings & Payment Details List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#1C1917]">
              Booking &amp; Payment Ledger ({filteredBookings.length})
            </p>
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="text-xs font-medium text-[#6B214A] hover:underline cursor-pointer"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-xs text-[#57534E] py-6 text-center">
              Loading bookings &amp; payments...
            </p>
          ) : filteredBookings.length === 0 ? (
            <p className="text-xs text-[#57534E] py-8 text-center bg-white rounded-xl border border-dashed border-[#E4DFD7]">
              No matching bookings found. Online appointments and payment details appear here immediately.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((bk) => {
                const balanceDue = Math.max(0, bk.finalTotal - bk.amountPaid);
                const selectedMethod =
                  collectMethodById[bk.id] || bk.paymentMethod || 'upi';

                return (
                  <article
                    key={bk.id}
                    className="p-4 sm:p-5 rounded-xl bg-white border border-[#E4DFD7] space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#1C1917] tabular-nums">
                            {bk.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#1C1917]">
                            {bk.customerName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#57534E] tabular-nums">{bk.phone}</span>
                        </div>
                        <p className="text-sm font-medium text-[#6B214A]">
                          {bk.serviceNames.join(' · ')}
                        </p>
                        <p className="text-xs text-[#57534E] tabular-nums">
                          {bk.date} at {bk.timeSlot}
                          {bk.notes ? ` · Note: ${bk.notes}` : ''}
                        </p>
                      </div>

                      {/* Payment Summary Block */}
                      <div className="md:text-right text-xs space-y-1 shrink-0">
                        <p className="text-base font-semibold text-[#1C1917] tabular-nums">
                          Total {formatINR(bk.finalTotal)}
                        </p>
                        <p
                          className={`font-semibold tabular-nums ${
                            bk.paymentStatus === 'paid'
                              ? 'text-[#166534]'
                              : bk.paymentStatus === 'advance_paid'
                              ? 'text-[#9A7B4F]'
                              : 'text-[#991B1B]'
                          }`}
                        >
                          {bk.paymentStatus === 'paid'
                            ? `Paid (${bk.paymentMethod.toUpperCase()})`
                            : bk.paymentStatus === 'advance_paid'
                            ? `Advance Paid ${formatINR(bk.amountPaid)} · Due ${formatINR(balanceDue)}`
                            : `Pay After Visit · Due ${formatINR(balanceDue)}`}
                        </p>
                        {bk.paymentReference && (
                          <p className="text-[11px] text-[#57534E] tabular-nums">
                            UTR: {bk.paymentReference}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Owner & Staff Actions Row */}
                    <div className="pt-3 border-t border-[#E4DFD7] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Status Select */}
                        <select
                          aria-label={`Status for ${bk.code}`}
                          value={bk.status}
                          onChange={(e) =>
                            void patchBooking(bk.id, {
                              status: e.target.value as BookingRecord['status'],
                            })
                          }
                          className="px-2.5 py-1.5 text-xs border border-[#D6CFC5] rounded-lg bg-[#FAF9F7] text-[#1C1917]"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>

                        {/* Staff Assignment */}
                        <div className="inline-flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-[#9A7B4F]" />
                          <select
                            aria-label={`Assign staff for ${bk.code}`}
                            value={bk.assignedStaff || ''}
                            onChange={(e) =>
                              void patchBooking(bk.id, {
                                assignedStaff: e.target.value,
                              })
                            }
                            className="px-2.5 py-1.5 text-xs border border-[#D6CFC5] rounded-lg bg-[#FAF9F7] text-[#1C1917]"
                          >
                            <option value="">Assign Staff</option>
                            {STAFF_MEMBERS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Collect Remaining Payment Control */}
                        {bk.status !== 'cancelled' && bk.paymentStatus !== 'paid' && (
                          <div className="inline-flex items-center gap-1.5">
                            <select
                              aria-label={`Payment method for ${bk.code}`}
                              value={selectedMethod}
                              onChange={(e) =>
                                setCollectMethodById((prev) => ({
                                  ...prev,
                                  [bk.id]: e.target.value as PaymentMethod,
                                }))
                              }
                              className="px-2 py-1.5 text-xs border border-[#D6CFC5] rounded-lg bg-[#FAF9F7] text-[#1C1917]"
                            >
                              <option value="upi">UPI</option>
                              <option value="cash">Cash</option>
                              <option value="card">Card</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => void handleMarkPaid(bk)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer"
                            >
                              <IndianRupee className="w-3 h-3" />
                              <span>Collect {formatINR(balanceDue)}</span>
                            </button>
                          </div>
                        )}

                        {bk.paymentStatus === 'paid' && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Settled</span>
                          </span>
                        )}
                      </div>

                      {/* WhatsApp Direct Client Connect */}
                      <a
                        href={buildWhatsAppUrl(
                          bk.phone,
                          buildCustomerWhatsAppMessage(bk)
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] hover:bg-[#DCFCE7] rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp Client</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Walk-In Stamp Issuer + Owner Loyalty Directory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
          <form
            onSubmit={handleWalkInStamp}
            className="lg:col-span-6 p-5 rounded-xl bg-white border border-[#E4DFD7] space-y-3"
          >
            <p className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
              <Stamp className="w-3.5 h-3.5 text-[#6B214A]" />
              <span>Issue Walk-In Loyalty Stamp</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="tel"
                inputMode="numeric"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                placeholder="Mobile (10 digits)"
                className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg tabular-nums"
              />
              <input
                type="text"
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                placeholder="Customer name"
                className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg"
              />
              <input
                type="text"
                value={walkInNote}
                onChange={(e) => setWalkInNote(e.target.value)}
                placeholder="Service note"
                className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#D6CFC5] rounded-lg"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg cursor-pointer"
              >
                Add +1 Stamp
              </button>
              {stampFeedback && (
                <span className="text-xs font-medium text-[#166534]">
                  {stampFeedback}
                </span>
              )}
              {error && (
                <span className="text-xs font-medium text-[#991B1B]">{error}</span>
              )}
            </div>
          </form>

          {/* Top Loyalty Customers (Owner View) */}
          <div className="lg:col-span-6 p-5 rounded-xl bg-white border border-[#E4DFD7] space-y-3">
            <p className="text-xs font-semibold text-[#1C1917]">
              Loyal Client Directory ({loyaltyMembers.length})
            </p>
            {loyaltyMembers.length === 0 ? (
              <p className="text-xs text-[#57534E]">
                Customer stamp cards appear here automatically after their first booking or lookup.
              </p>
            ) : (
              <div className="divide-y divide-[#E4DFD7] max-h-36 overflow-y-auto">
                {loyaltyMembers.slice(0, 6).map((member) => (
                  <div
                    key={member.phone}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#1C1917]">
                        {member.name}
                      </span>{' '}
                      <span className="text-[#57534E] tabular-nums">
                        ({member.phone})
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="text-[#6B214A] font-medium">
                        {member.stamps}/8 · {member.tier.name}
                      </span>
                      <a
                        href={buildWhatsAppUrl(
                          member.phone,
                          `Vanakkam ${member.name}! You currently have ${member.stamps}/8 stamps at Subham Beauty (${member.tier.name}). Book your next visit at ${PARLOUR_INFO.addressLine1}, Omalur!`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#15803D] font-semibold hover:underline"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
