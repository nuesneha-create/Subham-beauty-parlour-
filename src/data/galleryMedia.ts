import heroAtelierImg from '../assets/images/hero_subham_atelier_1794755676026.jpg';
import bridalMuaImg from '../assets/images/gallery_bridal_mua_1794755676922.jpg';
import facialRitualImg from '../assets/images/gallery_facial_ritual_1794755677788.jpg';
import hairStylingImg from '../assets/images/gallery_hair_styling_1794755677346.jpg';
import mehndiNailsImg from '../assets/images/gallery_mehndi_nails_1794755677765.jpg';
import type { GalleryItem } from '../types.ts';

export const HERO_STUDIO_IMAGE = heroAtelierImg;

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-bridal-1',
    title: 'Muhurtham Dewy Bridal Finish',
    category: 'Bridal & Makeup',
    image: bridalMuaImg,
    serviceId: 'hd-south-indian-bridal',
    caption: 'Luminous skin-first HD foundation with antique gold jewellery & mallipoo hair setting.',
    technique: 'Waterproof HD Skin Prep · Soft Kohl Eye Definition · Silk Draping',
  },
  {
    id: 'gal-facial-1',
    title: 'Saffron & Rose Botanical Ritual',
    category: 'Facials & Skin',
    image: facialRitualImg,
    serviceId: 'saffron-rose-glow-facial',
    caption: 'Freshly blended saffron infusion and rose clay mask tailored for warm-climate skin hydration.',
    technique: 'Enzyme Steam Cleanse · Lymphatic Massage · Cooling Botanical Mask',
  },
  {
    id: 'gal-hair-1',
    title: 'Sculpted Waves & Jasmine Pinning',
    category: 'Hair & Scalp',
    image: hairStylingImg,
    serviceId: 'bridal-jasmine-hairstyle',
    caption: 'Keratin-smoothed glossy waves accented with fresh jasmine buds and heritage hairpins.',
    technique: 'Silk Heat Protection · Soft Barrel Waves · Floral Placement',
  },
  {
    id: 'gal-mehndi-1',
    title: 'Fine-Line Henna & Pearl Manicure',
    category: 'Hands, Feet & Mehndi',
    image: mehndiNailsImg,
    serviceId: 'bridal-mehndi-art',
    caption: 'Intricate bridal mandala mehndi paired with a luminous pearl-glazed spa manicure.',
    technique: 'Organic Sojat Henna · Rose Salt Exfoliation · Pearl Gel-Shine Finish',
  },
  {
    id: 'gal-studio-1',
    title: 'The Omalur Bridal Suite',
    category: 'Bridal & Makeup',
    image: heroAtelierImg,
    serviceId: 'airbrush-muhurtham-bridal',
    caption: 'Calm private styling stations designed for relaxed pre-ceremony bridal preparation.',
    technique: 'Daylight-Balanced Vanity Lighting · Private Saree Dressing Corner',
  },
];
