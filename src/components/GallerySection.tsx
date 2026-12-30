import { useState } from 'react';
import { X, ArrowUpRight, Image as ImageIcon, Instagram } from 'lucide-react';
import { GALLERY_ITEMS } from '../data/galleryMedia.ts';
import { SERVICES, SERVICE_CATEGORIES, PARLOUR_INFO, formatINR } from '../data/catalog.ts';
import type { GalleryItem, ServiceCategory } from '../types.ts';

interface GallerySectionProps {
  onBookLook: (serviceId: string) => void;
}

export function GallerySection({ onBookLook }: GallerySectionProps) {
  const [filter, setFilter] = useState<'All' | ServiceCategory>('All');
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleItems =
    filter === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === filter);

  const getLinkedService = (serviceId: string) =>
    SERVICES.find((s) => s.id === serviceId);

  return (
    <section id="gallery" className="py-14 sm:py-20 bg-[#F2EFEA]/65 border-b border-[#E4DFD7]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-[#9A7B4F] mb-2">
              Portfolio &amp; Studio Craft
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight">
              Signature Looks from Our Studio
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#57534E] max-w-2xl">
              Explore bridal makeup, herbal facial rituals, jasmine hair styling, and fine-line mehndi crafted at Subham Beauty. Select any piece to inspect techniques or book the look directly.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                'All',
                ...SERVICE_CATEGORIES.filter((cat) =>
                  GALLERY_ITEMS.some((item) => item.category === cat)
                ),
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === cat
                    ? 'bg-[#6B214A] text-white border-[#6B214A]'
                    : 'bg-white text-[#57534E] border-[#E4DFD7] hover:text-[#1C1917]'
                }`}
              >
                {cat === 'All' ? 'All Work' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Consistent 4:3 Editorial Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item, idx) => {
            const linkedService = getLinkedService(item.serviceId);
            const hasFailed = Boolean(failedImages[item.id]);

            return (
              <article
                key={item.id}
                className={`group rounded-xl overflow-hidden bg-white border border-[#E4DFD7] transition-transform duration-200 hover:-translate-y-0.5 ${
                  idx === 0 && visibleItems.length >= 4 ? 'lg:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveItem(item)}
                  className="w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B214A]"
                >
                  <div
                    className={`w-full overflow-hidden bg-[#E9E4DC] ${
                      idx === 0 && visibleItems.length >= 4
                        ? 'aspect-[4/3] lg:aspect-[16/9]'
                        : 'aspect-[4/3]'
                    }`}
                  >
                    {!hasFailed ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#57534E]">
                        <ImageIcon className="w-7 h-7 mb-2 text-[#9A7B4F]" />
                        <p className="font-display text-xl text-[#1C1917]">{item.title}</p>
                      </div>
                    )}
                  </div>

                  <div className="p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3 text-xs text-[#9A7B4F] font-medium">
                      <span>{item.category}</span>
                      {linkedService && (
                        <span className="tabular-nums text-[#57534E]">
                          {formatINR(linkedService.price)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#1C1917] group-hover:text-[#6B214A] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#57534E] line-clamp-2">
                      {item.caption}
                    </p>
                    <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B214A]">
                      <span>Inspect Look &amp; Book</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </p>
                  </div>
                </button>
              </article>
            );
          })}
        </div>

        {/* Instagram Connect Card */}
        <div className="mt-10 p-6 sm:p-7 rounded-xl bg-white border border-[#E4DFD7] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-[#6B214A]/10 text-[#6B214A] flex items-center justify-center shrink-0">
              <Instagram className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#9A7B4F]">
                {PARLOUR_INFO.brandFull} · {PARLOUR_INFO.established}
              </p>
              <h3 className="mt-0.5 font-display text-2xl font-semibold text-[#1C1917]">
                Connect with @{PARLOUR_INFO.instagramHandle}
              </h3>
              <p className="mt-1 text-sm text-[#57534E]">
                Watch our latest hair transformation reels, manicure &amp; pedicure finishes, bridal transformations, and seasonal special offers on Instagram.
              </p>
            </div>
          </div>

          <a
            href={PARLOUR_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Instagram className="w-4 h-4" />
            <span>Follow on Instagram</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Lightbox Detail Modal */}
      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 sm:p-6"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="bg-white rounded-xl max-w-3xl w-full overflow-hidden border border-[#E4DFD7] shadow-xl grid grid-cols-1 md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:col-span-7 bg-[#F2EFEA] aspect-[4/3] md:aspect-auto">
              <img
                src={activeItem.image}
                alt={activeItem.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-5 p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium text-[#9A7B4F]">
                    {activeItem.category}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveItem(null)}
                    aria-label="Close gallery preview"
                    className="p-1.5 rounded-lg text-[#57534E] hover:bg-[#F2EFEA] hover:text-[#1C1917] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                  {activeItem.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
                  {activeItem.caption}
                </p>

                <div className="mt-5 pt-4 border-t border-[#E4DFD7]">
                  <p className="text-xs font-medium text-[#1C1917] mb-1">
                    Studio Technique
                  </p>
                  <p className="text-xs leading-relaxed text-[#57534E]">
                    {activeItem.technique}
                  </p>
                </div>
              </div>

              {(() => {
                const service = getLinkedService(activeItem.serviceId);
                return (
                  <div className="pt-4 border-t border-[#E4DFD7] space-y-3">
                    {service && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-[#1C1917]">{service.name}</span>
                        <span className="font-semibold text-[#6B214A] tabular-nums">
                          {formatINR(service.price)}
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const targetServiceId = activeItem.serviceId;
                        setActiveItem(null);
                        onBookLook(targetServiceId);
                      }}
                      className="w-full py-3 px-4 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors cursor-pointer"
                    >
                      Book This Look
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
