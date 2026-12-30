import { useEffect, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Navigation, MapPin } from 'lucide-react';
import { PARLOUR_INFO } from '../data/catalog.ts';

interface ResolvedLocation {
  lat: number;
  lng: number;
  placeId?: string;
  formattedAddress?: string;
}

interface PlacesFallbackProps {
  onResolved: (loc: ResolvedLocation) => void;
}

function PlacesClientResolver({ onResolved }: PlacesFallbackProps) {
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!placesLib) return;
    let cancelled = false;

    const lookup = async () => {
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery:
            'Karur Vysya Bank, Dharmapuri Main Road, Omalur, Tamil Nadu 636455',
          fields: ['id', 'location', 'formattedAddress'],
          maxResultCount: 1,
          region: 'IN',
          language: 'en',
        });

        const first = places?.[0];
        if (!cancelled && first?.location) {
          onResolved({
            lat: first.location.lat(),
            lng: first.location.lng(),
            placeId: first.id,
            formattedAddress: first.formattedAddress || PARLOUR_INFO.fullAddress,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    };

    void lookup();
    return () => {
      cancelled = true;
    };
  }, [placesLib, onResolved]);

  return null;
}

function ParlourMarker({ location }: { location: ResolvedLocation }) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [markerRef, marker] = useAdvancedMarkerRef();

  const directionsHref = buildDirectionsUrl(location);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: location.lat, lng: location.lng }}
        title={`${PARLOUR_INFO.name} — ${PARLOUR_INFO.addressLine1}`}
        onClick={() => setInfoOpen(true)}
      >
        <Pin
          background="#6B214A"
          borderColor="#FFFFFF"
          glyphColor="#FAF9F7"
          scale={1.15}
        />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={240}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="text-[#1C1917] p-0.5 space-y-1.5">
            <p className="font-semibold text-sm">{PARLOUR_INFO.name}</p>
            <p className="text-xs text-[#57534E] leading-snug">
              {PARLOUR_INFO.fullAddress}
            </p>
            <a
              href={directionsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B214A] hover:underline"
            >
              <Navigation className="w-3 h-3" />
              <span>Open Directions</span>
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function buildDirectionsUrl(location: ResolvedLocation | null): string {
  const destinationText = encodeURIComponent(
    `${PARLOUR_INFO.name}, Opposite Karur Vysya Bank, Dharmapuri Main Road, Omalur, Tamil Nadu 636455`
  );
  if (location?.placeId) {
    return `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}&destination_place_id=${encodeURIComponent(
      location.placeId
    )}`;
  }
  if (location) {
    return `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${destinationText}`;
}

export function FooterMap() {
  const envKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [apiKey, setApiKey] = useState<string>(envKey);
  const [location, setLocation] = useState<ResolvedLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    let active = true;

    const loadLocation = async () => {
      try {
        const res = await fetch('/api/maps/location');
        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }
        const data = (await res.json()) as {
          apiKey?: string;
          location?: ResolvedLocation | null;
          error?: { status?: string };
        };

        if (data.error?.status === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }

        if (!active) return;
        if (!envKey && data.apiKey) {
          setApiKey(data.apiKey);
        }
        if (data.location) {
          setLocation(data.location);
        }
      } catch {
        // Leave graceful fallback with one-click directions link
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLocation();
    return () => {
      active = false;
    };
  }, [envKey]);

  const directionsUrl = buildDirectionsUrl(location);

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#C8A97E]">
            Find Us on Google Maps
          </p>
          <p className="text-xs text-[#D6CFC5] mt-0.5">
            {PARLOUR_INFO.fullAddress}
          </p>
        </div>

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#6B214A] hover:bg-[#541839] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Get Directions</span>
        </a>
      </div>

      {/* Explicit sized container (>= 200px height) for Google Map */}
      <div className="h-60 w-full rounded-xl overflow-hidden border border-white/15 bg-[#262220] relative">
        {apiKey && !mapError ? (
          <APIProvider
            apiKey={apiKey}
            language="en"
            region="IN"
            onError={() => setMapError(true)}
          >
            {!location && <PlacesClientResolver onResolved={setLocation} />}
            {location ? (
              <GoogleMap
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                defaultCenter={{ lat: location.lat, lng: location.lng }}
                center={{ lat: location.lat, lng: location.lng }}
                defaultZoom={16}
                gestureHandling="cooperative"
                className="w-full h-full"
              >
                <ParlourMarker location={location} />
              </GoogleMap>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                <MapPin className="w-6 h-6 text-[#C8A97E] mb-2" />
                <p className="text-sm font-medium text-white">
                  {loading ? 'Loading Omalur map view...' : PARLOUR_INFO.name}
                </p>
                <p className="text-xs text-[#D6CFC5] mt-1 max-w-xs">
                  {PARLOUR_INFO.fullAddress}
                </p>
              </div>
            )}
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <MapPin className="w-6 h-6 text-[#C8A97E] mb-2" />
            <p className="text-sm font-medium text-white">{PARLOUR_INFO.name}</p>
            <p className="text-xs text-[#D6CFC5] mt-1 max-w-xs">
              {PARLOUR_INFO.fullAddress}
            </p>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 text-xs font-semibold text-[#C8A97E] hover:underline underline-offset-4"
            >
              Open Navigation in Google Maps
            </a>
          </div>
        )}
      </div>

      <p className="text-[11px] text-[#A8A29E]">
        Map powered by Google Maps Platform ·{' '}
        <a
          href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-[#D6CFC5]"
        >
          Google Maps End User Terms
        </a>
      </p>
    </div>
  );
}
