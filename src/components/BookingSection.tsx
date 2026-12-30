import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  MessageCircle,
  Smartphone,
  Sparkles,
  Store,
} from 'lucide-react';
import {
  SERVICES,
  SERVICE_CATEGORIES,
  TIME_SLOTS,
  PARLOUR_INFO,
  formatINR,
  normalizePhone,
  buildUpiPaymentLink,
  buildWhatsAppUrl,
} from '../data/catalog.ts';
import type {
  BookingRecord,
  LoyaltyProfile,
  PaymentMethod,
  PaymentOption,
  ServiceCategory,
} from '../types.ts';

interface BookingSectionProps {
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  phoneValue: string;
  onPhoneChange: (phone: string) => void;
  loyaltyProfile: LoyaltyProfile | null;
  bookingNotesPrefill: string;
  onBookingCompleted: (booking: BookingRecord, updatedLoyalty: LoyaltyProfile) => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function BookingSection({
  selectedServiceIds,
  onToggleService,
  phoneValue,
  onPhoneChange,
  loyaltyProfile,
  bookingNotesPrefill,
  onBookingCompleted,
}: BookingSectionProps) {
  const [customerName, setCustomerName] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [notes, setNotes] = useState('');
  const [redeemReward, setRedeemReward] = useState(false);
  const [bookingCategory, setBookingCategory] = useState<'All' | ServiceCategory>('All');

  const [paymentOption, setPaymentOption] = useState<PaymentOption>('after_visit');
  const [prePaymentMode, setPrePaymentMode] = useState<'full' | 'advance'>('full');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [paymentReference, setPaymentReference] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    booking: BookingRecord;
    loyalty: LoyaltyProfile;
  } | null>(null);

  useEffect(() => {
    if (bookingNotesPrefill) {
      setNotes(bookingNotesPrefill);
    }
  }, [bookingNotesPrefill]);

  useEffect(() => {
    if (loyaltyProfile?.name && loyaltyProfile.name !== 'Valued Guest' && !customerName) {
      setCustomerName(loyaltyProfile.name);
    }
    if ((loyaltyProfile?.rewardsAvailable ?? 0) === 0) {
      setRedeemReward(false);
    }
  }, [loyaltyProfile, customerName]);

  const selectedServices = useMemo(
    () => SERVICES.filter((s) => selectedServiceIds.includes(s.id)),
    [selectedServiceIds]
  );

  const visibleServices = useMemo(
    () =>
      bookingCategory === 'All'
        ? SERVICES
        : SERVICES.filter((s) => s.category === bookingCategory),
    [bookingCategory]
  );

  const pricing = useMemo(() => {
    const subtotal = selectedServices.reduce((sum, s) => sum + s.price, 0);
    const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMins, 0);
    const discountPercent = loyaltyProfile?.tier.discountPercent ?? 0;
    const discountAmount = Math.round((subtotal * discountPercent) / 100);
    const afterTier = Math.max(0, subtotal - discountAmount);
    const canRedeem = redeemReward && (loyaltyProfile?.rewardsAvailable ?? 0) > 0;
    const rewardCap = selectedServices.some((s) => s.id === 'saffron-rose-glow-facial')
      ? 950
      : 500;
    const rewardDiscountAmount = canRedeem ? Math.min(afterTier, rewardCap) : 0;
    const finalTotal = Math.max(0, afterTier - rewardDiscountAmount);

    const dueNow =
      paymentOption === 'pre_booking'
        ? prePaymentMode === 'advance' && finalTotal > 0
          ? Math.min(finalTotal, Math.max(100, Math.round(finalTotal * 0.3)))
          : finalTotal
        : 0;
    const dueAtParlour = Math.max(0, finalTotal - dueNow);

    return {
      subtotal,
      totalDuration,
      discountPercent,
      discountAmount,
      rewardDiscountAmount,
      finalTotal,
      dueNow,
      dueAtParlour,
    };
  }, [selectedServices, loyaltyProfile, redeemReward, paymentOption, prePaymentMode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (selectedServices.length === 0) {
      setSubmitError('Please select at least one beauty treatment to book.');
      return;
    }
    if (customerName.trim().length < 2) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (normalizePhone(phoneValue).length !== 10) {
      setSubmitError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (paymentOption === 'pre_booking' && paymentReference.trim().length < 4) {
      setSubmitError(
        'Please enter your UPI / online payment reference or transaction ID (min 4 characters) to complete pre-booking payment.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phoneValue,
          date,
          timeSlot,
          serviceIds: selectedServiceIds,
          notes,
          redeemReward,
          paymentOption,
          prePaymentMode,
          paymentMethod: paymentOption === 'pre_booking' ? paymentMethod : 'cash',
          paymentReference:
            paymentOption === 'pre_booking' ? paymentReference.trim() : '',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not confirm your booking.');
      }

      setReceipt({ booking: data.booking, loyalty: data.loyalty });
      setRedeemReward(false);
      setPaymentReference('');
      onBookingCompleted(data.booking, data.loyalty);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to complete booking right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentOptionSwitch = (nextOption: PaymentOption) => {
    setPaymentOption(nextOption);
    if (nextOption === 'pre_booking' && paymentMethod === 'cash') {
      setPaymentMethod('upi');
    }
  };

  const upiHref = buildUpiPaymentLink(
    pricing.dueNow > 0 ? pricing.dueNow : pricing.finalTotal,
    `Subham Beauty Booking (${date})`
  );

  return (
    <section id="booking" className="py-14 sm:py-20 bg-[#F2EFEA]/65">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-[#9A7B4F] mb-2">
            Online Appointment &amp; Payment Desk
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight">
            Reserve Your Chair at Subham Beauty
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#57534E]">
            Choose your treatments, date, and preferred time slot. Pay online before your visit or settle directly at the parlour after your service.
          </p>
        </div>

        {receipt ? (
          <div className="p-6 sm:p-10 rounded-xl bg-white border border-[#E4DFD7] max-w-3xl">
            <div className="flex items-start gap-4 pb-6 border-b border-[#E4DFD7]">
              <CheckCircle2 className="w-7 h-7 text-[#166534] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#166534]">
                  Appointment Confirmed · {receipt.booking.code}
                </p>
                <h3 className="mt-1 font-display text-3xl font-semibold text-[#1C1917]">
                  We look forward to welcoming you, {receipt.booking.customerName}
                </h3>
                <p className="mt-1 text-sm text-[#57534E]">
                  {PARLOUR_INFO.name} · {PARLOUR_INFO.fullAddress}
                </p>
              </div>
            </div>

            <div className="py-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm border-b border-[#E4DFD7]">
              <div>
                <p className="text-xs text-[#57534E]">Date &amp; Time</p>
                <p className="mt-1 font-semibold text-[#1C1917] tabular-nums">
                  {receipt.booking.date} at {receipt.booking.timeSlot}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#57534E]">Payment Status</p>
                <p className="mt-1 font-semibold text-[#6B214A] text-base tabular-nums">
                  {receipt.booking.paymentStatus === 'paid'
                    ? `Paid Online (${formatINR(receipt.booking.amountPaid)})`
                    : receipt.booking.paymentStatus === 'advance_paid'
                    ? `Advance Paid ${formatINR(receipt.booking.amountPaid)} · Balance ${formatINR(
                        receipt.booking.finalTotal - receipt.booking.amountPaid
                      )}`
                    : `Pay After Visit (${formatINR(receipt.booking.finalTotal)})`}
                </p>
                {receipt.booking.paymentReference && (
                  <p className="text-xs text-[#57534E] tabular-nums mt-0.5">
                    Ref: {receipt.booking.paymentReference}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-[#57534E] mb-1.5">Booked Services</p>
                <p className="font-medium text-[#1C1917]">
                  {receipt.booking.serviceNames.join(' · ')}
                </p>
                {(receipt.booking.discountAmount > 0 ||
                  receipt.booking.rewardDiscountAmount > 0) && (
                  <p className="text-xs text-[#166534] tabular-nums mt-1">
                    Total Saved:{' '}
                    {formatINR(
                      receipt.booking.discountAmount +
                        receipt.booking.rewardDiscountAmount
                    )}{' '}
                    via Digital Loyalty
                  </p>
                )}
              </div>
            </div>

            <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm text-[#1C1917]">
                <Sparkles className="w-4 h-4 text-[#9A7B4F] shrink-0" />
                <span className="tabular-nums">
                  Loyalty Stamp Card updated: <strong>{receipt.loyalty.stamps}/8 stamps</strong> ({receipt.loyalty.tier.name})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={buildWhatsAppUrl(
                    PARLOUR_INFO.whatsappNumber,
                    `Vanakkam Subham Beauty! My booking ${receipt.booking.code} is confirmed.\nName: ${receipt.booking.customerName}\nDate: ${receipt.booking.date} at ${receipt.booking.timeSlot}\nServices: ${receipt.booking.serviceNames.join(', ')}\nTotal: ${formatINR(receipt.booking.finalTotal)}\nPayment: ${
                      receipt.booking.paymentStatus === 'paid'
                        ? `Pre-Booking Paid (${receipt.booking.paymentReference})`
                        : receipt.booking.paymentStatus === 'advance_paid'
                        ? `Advance Paid ${formatINR(receipt.booking.amountPaid)} (${receipt.booking.paymentReference})`
                        : 'Pay After Visiting Parlour'
                    }`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Book Another Visit
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Left Panel: Service Selection + Schedule */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 rounded-xl bg-white border border-[#E4DFD7]">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
                    1. Select Treatments
                  </h3>
                  <span className="text-xs text-[#57534E] tabular-nums">
                    {selectedServices.length} selected
                  </span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-2">
                  {(['All', ...SERVICE_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBookingCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        bookingCategory === cat
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-[#FAF9F7] text-[#57534E] border-[#E4DFD7] hover:text-[#1C1917]'
                      }`}
                    >
                      {cat === 'All' ? 'All' : cat}
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-[#E4DFD7] max-h-96 overflow-y-auto pr-1">
                  {visibleServices.map((service) => {
                    const checked = selectedServiceIds.includes(service.id);
                    return (
                      <label
                        key={service.id}
                        className="py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FAF9F7] px-2 rounded-lg transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                              checked
                                ? 'bg-[#6B214A] border-[#6B214A] text-white'
                                : 'bg-white border-[#C7BEB2]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleService(service.id)}
                            className="sr-only"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#1C1917] truncate">
                              {service.name}
                            </p>
                            <p className="text-xs text-[#57534E] tabular-nums">
                              {service.category} · {service.durationMins} mins
                            </p>
                          </div>
                        </div>

                        <span className="text-sm font-semibold text-[#1C1917] tabular-nums shrink-0">
                          {formatINR(service.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="p-6 rounded-xl bg-white border border-[#E4DFD7] space-y-5">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
                  2. Preferred Date &amp; Time
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-date"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] mb-2"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#9A7B4F]" />
                      <span>Appointment Date</span>
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      min={getTodayDateString()}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CFC5] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#6B214A] tabular-nums"
                    />
                  </div>

                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] mb-2">
                      <Clock className="w-3.5 h-3.5 text-[#9A7B4F]" />
                      <span>Studio Hours</span>
                    </p>
                    <p className="text-xs leading-relaxed text-[#57534E] py-2">
                      {PARLOUR_INFO.hours}. {PARLOUR_INFO.mondayNote}.
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#1C1917] mb-2.5">
                    Available Time Slots
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const active = timeSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTimeSlot(slot)}
                          className={`py-2.5 px-2 text-xs font-medium rounded-lg border transition-colors tabular-nums cursor-pointer ${
                            active
                              ? 'bg-[#6B214A] text-white border-[#6B214A]'
                              : 'bg-[#FAF9F7] text-[#1C1917] border-[#E4DFD7] hover:border-[#6B214A]'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Panel: Guest Details, Payment Option & Live Loyalty Summary */}
            <div className="lg:col-span-5 p-6 sm:p-7 rounded-xl bg-white border border-[#E4DFD7] space-y-5">
              <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
                3. Guest Details &amp; Payment
              </h3>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="block text-xs font-semibold text-[#1C1917] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Kavya Sundaram"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CFC5] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#6B214A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="block text-xs font-semibold text-[#1C1917] mb-1.5"
                  >
                    Mobile Number (WhatsApp &amp; Loyalty Stamps)
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={13}
                    value={phoneValue}
                    onChange={(e) => onPhoneChange(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CFC5] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#6B214A] tabular-nums"
                  />
                  {loyaltyProfile && (
                    <p className="mt-1.5 text-xs text-[#6B214A] font-medium tabular-nums">
                      Linked: {loyaltyProfile.tier.name} · {loyaltyProfile.stamps}/8 stamps
                      {loyaltyProfile.tier.discountPercent > 0
                        ? ` (${loyaltyProfile.tier.discountPercent}% discount applied)`
                        : ''}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-xs font-semibold text-[#1C1917] mb-1.5"
                  >
                    Notes or Skin / Bridal Preferences (optional)
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Skin sensitivity, saree draping, or bridal occasion date..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CFC5] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#6B214A]"
                  />
                </div>
              </div>

              {/* Payment Option Choice: Pre-Booking vs After Visiting */}
              <div className="pt-3 border-t border-[#E4DFD7] space-y-3">
                <p className="text-xs font-semibold text-[#1C1917]">
                  Choose Payment Option
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handlePaymentOptionSwitch('after_visit')}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      paymentOption === 'after_visit'
                        ? 'border-[#6B214A] bg-[#6B214A]/[0.04]'
                        : 'border-[#E4DFD7] bg-[#FAF9F7] hover:border-[#C7BEB2]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                      <Store className="w-3.5 h-3.5 text-[#6B214A]" />
                      <span>Pay After Visit</span>
                    </div>
                    <p className="text-[11px] text-[#57534E] mt-1">
                      Cash, UPI, or Card at the parlour after your service.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePaymentOptionSwitch('pre_booking')}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      paymentOption === 'pre_booking'
                        ? 'border-[#6B214A] bg-[#6B214A]/[0.04]'
                        : 'border-[#E4DFD7] bg-[#FAF9F7] hover:border-[#C7BEB2]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                      <Smartphone className="w-3.5 h-3.5 text-[#6B214A]" />
                      <span>Pre-Booking Pay</span>
                    </div>
                    <p className="text-[11px] text-[#57534E] mt-1">
                      Pay full amount or 30% booking advance via UPI now.
                    </p>
                  </button>
                </div>

                {paymentOption === 'pre_booking' && (
                  <div className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4DFD7] space-y-3">
                    <div className="flex items-center gap-1 p-1 bg-white rounded-md border border-[#E4DFD7]">
                      <button
                        type="button"
                        onClick={() => setPrePaymentMode('full')}
                        className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                          prePaymentMode === 'full'
                            ? 'bg-[#6B214A] text-white'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        Full (100%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrePaymentMode('advance')}
                        className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                          prePaymentMode === 'advance'
                            ? 'bg-[#6B214A] text-white'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        Advance (30%)
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#57534E]">
                        UPI ID: <strong className="text-[#1C1917]">{PARLOUR_INFO.upiId}</strong>
                      </span>
                      {pricing.dueNow > 0 && (
                        <a
                          href={upiHref}
                          className="inline-flex items-center gap-1 font-semibold text-[#6B214A] hover:underline"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay {formatINR(pricing.dueNow)} via UPI</span>
                        </a>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="payment-ref"
                        className="block text-[11px] font-semibold text-[#1C1917] mb-1"
                      >
                        UPI Reference / UTR Number
                      </label>
                      <input
                        id="payment-ref"
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="e.g. UTR4291837412"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#D6CFC5] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#6B214A] tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Reward Redemption Toggle if Eligible */}
              {loyaltyProfile && loyaltyProfile.rewardsAvailable > 0 && (
                <label className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FAF9F7] border border-[#9A7B4F]/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={redeemReward}
                    onChange={(e) => setRedeemReward(e.target.checked)}
                    className="mt-0.5 accent-[#6B214A]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-[#1C1917] flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-[#9A7B4F]" />
                      <span>Apply 8-Stamp Loyalty Reward</span>
                    </p>
                    <p className="text-[#57534E] mt-0.5">
                      Deduct up to ₹950 on Herbal Glow Facial or ₹500 off any package.
                    </p>
                  </div>
                </label>
              )}

              {/* Price Summary */}
              <div className="pt-4 border-t border-[#E4DFD7] space-y-2 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>
                    Selected Services ({selectedServices.length}) ·{' '}
                    <span className="tabular-nums">{pricing.totalDuration} mins</span>
                  </span>
                  <span className="tabular-nums text-[#1C1917]">
                    {formatINR(pricing.subtotal)}
                  </span>
                </div>

                {pricing.discountAmount > 0 && (
                  <div className="flex justify-between text-[#166534]">
                    <span>Loyalty Tier ({pricing.discountPercent}% Off)</span>
                    <span className="tabular-nums">-{formatINR(pricing.discountAmount)}</span>
                  </div>
                )}

                {pricing.rewardDiscountAmount > 0 && (
                  <div className="flex justify-between text-[#166534]">
                    <span>8-Stamp Reward Credit</span>
                    <span className="tabular-nums">
                      -{formatINR(pricing.rewardDiscountAmount)}
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-[#E4DFD7] flex justify-between items-baseline">
                  <span className="font-semibold text-[#1C1917]">Total Amount</span>
                  <span className="text-xl font-semibold text-[#6B214A] tabular-nums">
                    {formatINR(pricing.finalTotal)}
                  </span>
                </div>

                {paymentOption === 'pre_booking' && pricing.finalTotal > 0 && (
                  <div className="flex justify-between text-xs text-[#57534E] tabular-nums">
                    <span>Paying Now ({prePaymentMode === 'advance' ? '30% Advance' : 'Full'})</span>
                    <span className="font-semibold text-[#166534]">
                      {formatINR(pricing.dueNow)}
                      {pricing.dueAtParlour > 0
                        ? ` · Balance at Parlour ${formatINR(pricing.dueAtParlour)}`
                        : ''}
                    </span>
                  </div>
                )}
              </div>

              {submitError && (
                <p role="alert" className="text-xs font-medium text-[#991B1B]">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || selectedServices.length === 0}
                className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#6B214A] hover:bg-[#541839] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Confirming Appointment...'
                  : paymentOption === 'pre_booking'
                  ? `Confirm Pre-Paid Booking (${formatINR(pricing.dueNow)})`
                  : 'Confirm Booking (Pay After Visit)'}
              </button>

              <div className="flex items-center justify-center gap-3 text-[11px] text-[#57534E]">
                <a
                  href={buildWhatsAppUrl(
                    PARLOUR_INFO.whatsappNumber,
                    `Vanakkam Subham Beauty! I would like help booking an appointment.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#15803D] hover:underline"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Book or Enquire via WhatsApp</span>
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={`tel:${PARLOUR_INFO.phone}`}
                  className="font-medium text-[#1C1917] underline underline-offset-2 tabular-nums"
                >
                  Call {PARLOUR_INFO.phone}
                </a>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
