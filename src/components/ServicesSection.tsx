import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import {
  SERVICES,
  SERVICE_CATEGORIES,
  formatINR,
} from '../data/catalog.ts';
import type { ServiceCategory } from '../types.ts';

interface ServicesSectionProps {
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  onProceedToBooking: () => void;
  activeLoyaltyDiscountPercent: number;
}

export function ServicesSection({
  selectedServiceIds,
  onToggleService,
  onProceedToBooking,
  activeLoyaltyDiscountPercent,
}: ServicesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | ServiceCategory>('All');
  const [previewTierDiscount, setPreviewTierDiscount] = useState<number>(
    activeLoyaltyDiscountPercent > 0 ? activeLoyaltyDiscountPercent : 10
  );

  const effectiveDiscount =
    activeLoyaltyDiscountPercent > 0 ? activeLoyaltyDiscountPercent : previewTierDiscount;

  const filteredServices =
    activeCategory === 'All'
      ? SERVICES
      : SERVICES.filter((service) => service.category === activeCategory);

  return (
    <section id="services" className="py-14 sm:py-20 border-b border-[#E4DFD7]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-[#9A7B4F] mb-2">
              Services &amp; Transparent Rate Card
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight">
              Curated Treatments &amp; Loyalty Savings
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#57534E] max-w-2xl">
              Every service earns 1 digital stamp automatically. Silver Glow members (3+ stamps) save 10% and Gold Radiance members (6+ stamps) save 15% on every listed treatment.
            </p>
          </div>

          {/* Loyalty Rate Preview Switcher */}
          <div className="flex flex-col sm:items-end gap-2">
            <span className="text-xs text-[#57534E]">
              {activeLoyaltyDiscountPercent > 0
                ? `Your active loyalty rate: ${activeLoyaltyDiscountPercent}% off`
                : 'Preview member discount rates:'}
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-[#F2EFEA] rounded-lg border border-[#E4DFD7]">
              {[
                { label: 'Silver · 10% Off', value: 10 },
                { label: 'Gold · 15% Off', value: 15 },
              ].map((option) => {
                const isActive = effectiveDiscount === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setPreviewTierDiscount(option.value)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8">
          {(['All', ...SERVICE_CATEGORIES] as const).map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#57534E] border-[#E4DFD7] hover:border-[#1C1917] hover:text-[#1C1917]'
                }`}
              >
                {category === 'All' ? 'All Services' : category}
              </button>
            );
          })}
        </div>

        {/* Clean Price List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredServices.map((service) => {
            const isSelected = selectedServiceIds.includes(service.id);
            const memberPrice = Math.round(
              service.price * (1 - effectiveDiscount / 100)
            );

            return (
              <article
                key={service.id}
                className={`p-6 rounded-xl border transition-colors bg-white flex flex-col justify-between gap-5 ${
                  isSelected
                    ? 'border-[#6B214A] bg-[#6B214A]/[0.02]'
                    : 'border-[#E4DFD7] hover:border-[#C7BEB2]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#9A7B4F] font-medium">
                        {service.category} · {service.durationMins} mins
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-semibold text-[#1C1917] leading-snug">
                        {service.name}
                      </h3>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-lg font-semibold text-[#1C1917] tabular-nums">
                        {formatINR(service.price)}
                      </p>
                      <p className="text-xs font-medium text-[#6B214A] tabular-nums">
                        Member {formatINR(memberPrice)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
                    {service.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E4DFD7]/80 flex items-center justify-between gap-4">
                  <span className="text-xs text-[#57534E] tabular-nums">
                    Save {formatINR(service.price - memberPrice)} with {effectiveDiscount}% loyalty tier
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleService(service.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#6B214A] text-white hover:bg-[#541839]'
                        : 'bg-[#F2EFEA] text-[#1C1917] hover:bg-[#E7E2DA]'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Booking</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Sticky-free action bar when services are chosen */}
        {selectedServiceIds.length > 0 && (
          <div className="mt-8 p-5 rounded-xl bg-[#F2EFEA] border border-[#E4DFD7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#1C1917] tabular-nums">
                {selectedServiceIds.length}{' '}
                {selectedServiceIds.length === 1 ? 'treatment' : 'treatments'} ready to schedule
              </p>
              <p className="text-xs text-[#57534E] mt-0.5">
                Proceed to choose your preferred date, time slot, and apply your loyalty stamps.
              </p>
            </div>
            <button
              type="button"
              onClick={onProceedToBooking}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Continue to Booking
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
