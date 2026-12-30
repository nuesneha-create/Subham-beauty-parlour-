import { useEffect, useState, type FormEvent } from 'react';
import { Award, Check, Gift, Search, Stamp } from 'lucide-react';
import { LOYALTY_TIERS, normalizePhone } from '../data/catalog.ts';
import { BrandProfileAvatar } from './BrandProfileAvatar.tsx';
import type { LoyaltyProfile } from '../types.ts';

interface LoyaltySectionProps {
  profile: LoyaltyProfile | null;
  phoneInput: string;
  onPhoneLookup: (phone: string, name?: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  onBookNextStamp: () => void;
  onOpenReception: () => void;
}

export function LoyaltySection({
  profile,
  phoneInput,
  onPhoneLookup,
  isLoading,
  error,
  onBookNextStamp,
  onOpenReception,
}: LoyaltySectionProps) {
  const [localPhone, setLocalPhone] = useState(phoneInput);
  const [guestName, setGuestName] = useState('');

  useEffect(() => {
    setLocalPhone(phoneInput);
  }, [phoneInput]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onPhoneLookup(localPhone, guestName);
  };

  const filledStamps = profile?.stamps ?? 0;
  const stampsRemaining = Math.max(0, 8 - filledStamps);

  return (
    <section id="loyalty" className="py-14 sm:py-20 border-b border-[#E4DFD7]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Program Overview & Lookup */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#9A7B4F] mb-2">
                Digital Stamp Program
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight">
                Collect Stamps, Unlock Automatic Rewards
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#57534E]">
                No paper cards to lose. Your mobile number tracks every visit automatically—unlocking loyal member pricing from your third visit and a complimentary treatment at eight stamps.
              </p>
            </div>

            {/* Milestone Breakdown */}
            <div className="divide-y divide-[#E4DFD7] border-y border-[#E4DFD7]">
              {LOYALTY_TIERS.slice(1).map((tier) => (
                <div key={tier.id} className="py-3.5 flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">{tier.name}</p>
                    <p className="text-xs text-[#57534E] mt-0.5">{tier.perkSummary}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#6B214A] tabular-nums whitespace-nowrap shrink-0">
                    Stamp {tier.minStamps}
                  </span>
                </div>
              ))}
            </div>

            {/* Lookup Form */}
            <form onSubmit={handleSubmit} className="space-y-3 pt-1">
              <label
                htmlFor="loyalty-phone-input"
                className="block text-xs font-semibold text-[#1C1917]"
              >
                Check or activate your digital stamp card
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  id="loyalty-phone-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={localPhone}
                  onChange={(e) => setLocalPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CFC5] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#6B214A] tabular-nums"
                />
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name (if new)"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CFC5] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#6B214A]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={isLoading || normalizePhone(localPhone).length !== 10}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1C1917] hover:bg-[#332E2A] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{isLoading ? 'Checking...' : 'View My Stamp Card'}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenReception}
                  className="text-xs font-medium text-[#57534E] hover:text-[#6B214A] underline underline-offset-4 cursor-pointer"
                >
                  Owner &amp; Staff Portal
                </button>
              </div>
              {error && (
                <p role="alert" className="text-xs font-medium text-[#991B1B]">
                  {error}
                </p>
              )}
            </form>
          </div>

          {/* Right Column: Tactile 8-Stamp Digital Card */}
          <div className="lg:col-span-7">
            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[#E4DFD7]">
              {/* Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E4DFD7]">
                <div className="flex items-center gap-3.5">
                  <BrandProfileAvatar size="md" shape="circle" />
                  <div>
                    <p className="text-xs font-medium text-[#9A7B4F]">
                      Subham Beauty · Digital Loyalty Pass
                    </p>
                    <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                      {profile ? profile.name : 'Your 8-Visit Stamp Card'}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#57534E] tabular-nums">
                      {profile
                        ? `Mobile ${profile.phone} · ${profile.totalVisits} lifetime ${
                            profile.totalVisits === 1 ? 'visit' : 'visits'
                          }`
                        : 'Enter your 10-digit mobile number or book an appointment to start collecting'}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs text-[#57534E]">Current Tier</p>
                  <p className="text-sm font-semibold text-[#6B214A]">
                    {profile ? profile.tier.name : 'Welcome Member'}
                  </p>
                  {profile && profile.tier.discountPercent > 0 && (
                    <p className="text-xs font-medium text-[#1C1917] tabular-nums mt-0.5">
                      {profile.tier.discountPercent}% automatic discount active
                    </p>
                  )}
                </div>
              </div>

              {/* 8-Stamp Grid */}
              <div className="py-7">
                <div className="grid grid-cols-4 gap-3 sm:gap-4">
                  {Array.from({ length: 8 }, (_, index) => {
                    const stampNum = index + 1;
                    const isEarned = stampNum <= filledStamps;
                    const isMilestone3 = stampNum === 3;
                    const isMilestone6 = stampNum === 6;
                    const isMilestone8 = stampNum === 8;

                    return (
                      <div
                        key={stampNum}
                        className={`relative rounded-xl border p-3 sm:p-4 flex flex-col items-center justify-center text-center min-h-[88px] sm:min-h-[104px] transition-colors ${
                          isEarned
                            ? 'bg-[#6B214A] border-[#6B214A] text-white'
                            : isMilestone8
                            ? 'bg-[#FAF9F7] border-[#9A7B4F]/60 border-dashed text-[#1C1917]'
                            : 'bg-[#FAF9F7] border-[#E4DFD7] text-[#57534E]'
                        }`}
                      >
                        {isEarned ? (
                          <div className="w-8 h-8 rounded-full border border-white/40 flex items-center justify-center mb-1.5">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : isMilestone8 ? (
                          <Gift className="w-5 h-5 text-[#9A7B4F] mb-1.5" />
                        ) : (
                          <Stamp className="w-4 h-4 text-[#A8A29E] mb-1.5" />
                        )}

                        <span className="text-xs font-semibold tabular-nums">
                          {isMilestone3
                            ? '3 · 10% Off'
                            : isMilestone6
                            ? '6 · 15% Off'
                            : isMilestone8
                            ? '8 · Free Gift'
                            : `Stamp ${stampNum}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reward Banner & History */}
              <div className="pt-5 border-t border-[#E4DFD7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Award className="w-5 h-5 text-[#9A7B4F] shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-[#57534E]">
                    {profile && profile.rewardsAvailable > 0 ? (
                      <p className="font-semibold text-[#6B214A]">
                        You have {profile.rewardsAvailable} unlocked reward ready (Free Herbal Glow Facial worth ₹950 or ₹500 off)!
                      </p>
                    ) : (
                      <p className="tabular-nums">
                        <span className="font-semibold text-[#1C1917]">
                          {stampsRemaining} more {stampsRemaining === 1 ? 'visit' : 'visits'}
                        </span>{' '}
                        until your complimentary Herbal Glow Facial or ₹500 bridal &amp; hair credit.
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onBookNextStamp}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {profile && profile.rewardsAvailable > 0
                    ? 'Redeem in Booking'
                    : 'Book & Earn Stamp'}
                </button>
              </div>

              {/* Recent Automatic Visit History */}
              {profile && profile.history.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[#E4DFD7]">
                  <p className="text-xs font-semibold text-[#1C1917] mb-3">
                    Recent Visit &amp; Stamp Ledger
                  </p>
                  <ul className="space-y-2">
                    {profile.history.slice(0, 4).map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between gap-4 text-xs text-[#57534E]"
                      >
                        <span className="truncate">{entry.note}</span>
                        <span className="tabular-nums whitespace-nowrap shrink-0 font-medium text-[#1C1917]">
                          {entry.stampsDelta > 0 ? `+${entry.stampsDelta} stamp` : 'Reward used'} ·{' '}
                          {new Date(entry.date).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
