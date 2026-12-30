import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  LocateFixed,
  MapPin,
  MessageCircle,
  Navigation,
  Share2,
} from 'lucide-react';
import { PARLOUR_INFO, buildWhatsAppUrl } from '../data/catalog.ts';

interface NearbyHub {
  placeId: string;
  name: string;
  address: string;
  category: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

interface ParlourCoords {
  lat: number;
  lng: number;
  placeId?: string;
}

interface NearbyOmalurSectionProps {
  onBookVisit: () => void;
  onOpenOutreach: () => void;
}

function calcDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function NearbyOmalurSection({
  onBookVisit,
  onOpenOutreach,
}: NearbyOmalurSectionProps) {
  const [hubs, setHubs] = useState<NearbyHub[]>([]);
  const [parlourCoords, setParlourCoords] = useState<ParlourCoords | null>(null);
  const [loading, setLoading] = useState(true);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    const loadNearby = async () => {
      try {
        const res = await fetch('/api/maps/nearby-hubs');
        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }
        const data = (await res.json()) as {
          hubs?: NearbyHub[];
          parlourLocation?: ParlourCoords | null;
          error?: { status?: string };
        };
        if (data.error?.status === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }
        if (active) {
          setHubs(Array.isArray(data.hubs) ? data.hubs : []);
          setParlourCoords(data.parlourLocation ?? null);
        }
      } catch {
        // Keep clean fallback if Places lookup fails
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadNearby();
    return () => {
      active = false;
    };
  }, []);

  const buildStudioDirections = (originLat?: number, originLng?: number) => {
    const dest = parlourCoords
      ? `${parlourCoords.lat},${parlourCoords.lng}`
      : encodeURIComponent(PARLOUR_INFO.fullAddress);
    const placeParam = parlourCoords?.placeId
      ? `&destination_place_id=${encodeURIComponent(parlourCoords.placeId)}`
      : '';
    const originParam =
      originLat !== undefined && originLng !== undefined
        ? `&origin=${originLat},${originLng}`
        : '';
    return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${dest}${placeParam}`;
  };

  const handleLocateMe = () => {
    setLocError(null);
    if (!navigator.geolocation) {
      setLocError('Location sharing is unavailable on this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        setLocError('Location permission denied. You can still use the nearby Omalur hubs below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleCopyWebsiteLink = async () => {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const userDistanceKm =
    userCoords && parlourCoords
      ? calcDistanceKm(userCoords.lat, userCoords.lng, parlourCoords.lat, parlourCoords.lng)
      : null;

  const websiteUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const shareWhatsAppHref = buildWhatsAppUrl(
    '',
    `Check out ${PARLOUR_INFO.name} (${PARLOUR_INFO.addressLine1}, Omalur 636455)!\nBridal Makeup, Korean & HydraFacial, Hair Cuts from ₹300, Nail Extensions, Mehndi & Waxing.\nBook online & collect digital loyalty stamps: ${websiteUrl}\nCall: ${PARLOUR_INFO.phone}`
  );

  return (
    <section
      id="nearby-omalur"
      className="py-14 sm:py-20 bg-white border-b border-[#E4DFD7]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
        {/* Top Row: Omalur Discovery Header + Direct Distance / Share Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#9A7B4F] mb-2">
              Omalur &amp; Nearby Local Discovery
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight">
              Easy to Reach Across Omalur &amp; Surrounding Towns
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#57534E]">
              Located right at {PARLOUR_INFO.addressLine1}, Dharmapuri Main Road, Omalur 636455. Check how close our studio is to your nearby bus stop, bank, or college—or share our booking page with friends nearby.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleLocateMe}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>Find Distance from Me</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyWebsiteLink()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1C1917] bg-[#FAF9F7] border border-[#D6CFC5] hover:border-[#6B214A] rounded-lg transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#166534]" />
                  <span>Website Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Website Link</span>
                </>
              )}
            </button>

            <a
              href={shareWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] hover:bg-[#DCFCE7] rounded-lg transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share in WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Consent-Based Live Distance Card */}
        {(userCoords || locError) && (
          <div className="p-4 sm:p-5 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {userCoords ? (
              <>
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#6B214A] shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-semibold text-[#1C1917] tabular-nums">
                      {userDistanceKm !== null
                        ? `You are approximately ${userDistanceKm} km from Subham Beauty, Omalur.`
                        : 'Your location is ready for navigation to Subham Beauty.'}
                    </p>
                    <p className="text-[#57534E] text-xs mt-0.5">
                      Tap below for turn-by-turn directions or book your chair before arriving.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <a
                    href={buildStudioDirections(userCoords.lat, userCoords.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1C1917] hover:bg-[#332E2A] rounded-lg transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Navigate to Studio</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setUserCoords(null)}
                    className="px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    Clear Location
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#991B1B] font-medium">{locError}</p>
            )}
          </div>
        )}

        {/* Nearby Omalur Landmarks & Commuter Hubs from Google Maps Places API */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#1C1917]">
              Nearby Omalur Landmarks &amp; Transit Stops (via Google Maps)
            </p>
            <button
              type="button"
              onClick={onOpenOutreach}
              className="text-xs font-semibold text-[#6B214A] hover:underline self-start sm:self-auto cursor-pointer"
            >
              Owner: Launch Local Omalur WhatsApp &amp; Instagram Campaign
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7] animate-pulse"
                />
              ))}
            </div>
          ) : hubs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {hubs.slice(0, 6).map((hub) => (
                <article
                  key={hub.placeId}
                  className="p-4 sm:p-5 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#9A7B4F]">
                      <span>{hub.category}</span>
                      <span className="tabular-nums text-[#6B214A] font-semibold">
                        {hub.distanceKm} km away
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#1C1917] leading-snug">
                      {hub.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#57534E] line-clamp-1">
                      {hub.address}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E4DFD7] flex items-center justify-between gap-3">
                    <a
                      href={buildStudioDirections(hub.lat, hub.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B214A] hover:underline"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Route to Studio</span>
                    </a>

                    <button
                      type="button"
                      onClick={onBookVisit}
                      className="text-xs font-semibold text-[#1C1917] hover:text-[#6B214A] cursor-pointer"
                    >
                      Book Visit
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-[#FAF9F7] border border-[#E4DFD7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-[#57534E]">
                <p className="font-semibold text-[#1C1917]">
                  {PARLOUR_INFO.addressLine1} · {PARLOUR_INFO.addressLine2}
                </p>
                <p className="mt-0.5">
                  Serving guests across Omalur Town, Dharmapuri Main Road, and nearby Salem routes.
                </p>
              </div>
              <a
                href={buildStudioDirections()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg whitespace-nowrap shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Open Google Maps</span>
              </a>
            </div>
          )}
        </div>

        {/* Invite CTA Banner */}
        <div className="p-6 sm:p-7 rounded-xl bg-[#1C1917] text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#C8A97E]">
              Walk-In &amp; Online Reservations Welcome
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold">
              Planning a Visit Around Omalur Today?
            </h3>
            <p className="text-xs sm:text-sm text-[#D6CFC5]">
              Reserve your slot online to skip wait times and automatically earn your first digital loyalty stamp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBookVisit}
              className="px-5 py-3 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors cursor-pointer"
            >
              Book Studio Slot
            </button>
            <a
              href={buildWhatsAppUrl(
                PARLOUR_INFO.whatsappNumber,
                'Vanakkam Subham Beauty! I am near Omalur and want to visit your studio today.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#1C1917] bg-white hover:bg-[#F2EFEA] rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#15803D]" />
              <span>WhatsApp Desk</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
