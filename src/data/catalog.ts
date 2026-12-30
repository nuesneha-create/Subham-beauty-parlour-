import type { BeautyService, LoyaltyTierInfo, ServiceCategory } from '../types.ts';

export const PARLOUR_INFO = {
  name: 'Subham Beauty',
  brandFull: 'Subham Beauty Complex',
  established: 'Est. 2024',
  tagline: 'Bridal Studio, Skin Rituals & Hair Artistry',
  addressLine1: 'Opposite Karur Vysya Bank',
  addressLine2: 'Dharmapuri Main Road, Omalur - 636455',
  fullAddress: 'Opposite Karur Vysya Bank, Dharmapuri Main Road, Omalur 636455',
  phone: '6381560956',
  phoneFormatted: '+91 63815 60956',
  whatsappNumber: '916381560956',
  upiId: '6381560956@upi',
  instagramHandle: 'subham_beauty_official',
  instagramUrl: 'https://www.instagram.com/subham_beauty_official/',
  profileImage: '/assets/aistudio/image_1c82d367__2__f8808726.jpg',
  hours: 'Tuesday – Sunday · 9:30 AM to 8:00 PM',
  mondayNote: 'Open Mondays by prior bridal appointment',
};

export const STAFF_MEMBERS: string[] = [
  'Subha (Owner & Bridal Lead)',
  'Priya (Skin & Facial Specialist)',
  'Divya (Hair & Mehndi Artist)',
];

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const clean = phoneDigits.replace(/\D/g, '');
  const fullNumber = clean.length === 10 ? `91${clean}` : clean || PARLOUR_INFO.whatsappNumber;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function buildUpiPaymentLink(amount: number, note: string): string {
  const params = new URLSearchParams({
    pa: PARLOUR_INFO.upiId,
    pn: PARLOUR_INFO.name,
    am: String(Math.max(1, Math.round(amount))),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Bridal & Makeup',
  'Facials & Skin',
  'Hair & Scalp',
  'Hands, Feet & Mehndi',
  'Massage & Wellness',
];

export const SERVICES: BeautyService[] = [
  {
    id: 'hd-south-indian-bridal',
    name: 'South Indian HD Bridal Makeup',
    category: 'Bridal & Makeup',
    durationMins: 150,
    price: 8500,
    description:
      'Long-wear sweat-resistant HD base, eye artistry, silk saree pre-pleating & draping, and fresh jasmine hair setting.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'airbrush-muhurtham-bridal',
    name: 'Signature Muhurtham & Reception Package',
    category: 'Bridal & Makeup',
    durationMins: 180,
    price: 12500,
    description:
      'Custom waterproof skin-finish makeup, luxury lash styling, traditional jewellery setting, and trial consultation.',
    loyaltyEligible: true,
  },
  {
    id: 'party-saree-makeup',
    name: 'Party & Festive Makeup with Draping',
    category: 'Bridal & Makeup',
    durationMins: 75,
    price: 2400,
    description:
      'Luminous soft-glam makeup tailored to your skin undertone with neat saree or half-saree draping.',
    loyaltyEligible: true,
  },
  {
    id: 'korean-glass-skin-facial',
    name: 'Korean Glass Skin Facial',
    category: 'Facials & Skin',
    durationMins: 75,
    price: 2200,
    description:
      'Multi-step K-beauty double cleanse, fermented rice & hyaluronic essence layering, ultrasonic hydration boost, hydro-jelly mask, and Gua Sha sculpting for dewy glass-skin glow.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'hydra-facial-renewal',
    name: 'HydraFacial MD Deep Skin Renewal',
    category: 'Facials & Skin',
    durationMins: 60,
    price: 2500,
    description:
      'Vortex hydro-dermabrasion, painless pore extraction, gentle AHA/BHA peel, intense peptide & hyaluronic serum infusion, and soothing LED light therapy.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'diamond-pearl-bridal-facial',
    name: 'Signature Diamond & Pearl Bridal Facial',
    category: 'Facials & Skin',
    durationMins: 90,
    price: 2400,
    description:
      'Pre-wedding luminous polish featuring pearl & diamond micro-essence, firming collagen massage, and high-radiance bridal sheet mask for camera-ready skin.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'gold-radiance-bridal-facial',
    name: '24K Gold Radiance Bridal Facial',
    category: 'Facials & Skin',
    durationMins: 75,
    price: 1800,
    description:
      'Deep hydration and brightening therapy formulated to restore bounce and even tone ahead of weddings and celebrations.',
    loyaltyEligible: true,
  },
  {
    id: 'red-wine-facial',
    name: 'Red Wine Anti-Aging & Radiance Facial',
    category: 'Facials & Skin',
    durationMins: 60,
    price: 1500,
    description:
      'Resveratrol & grape polyphenol antioxidant ritual that tightens pores, boosts micro-circulation, softens fine lines, and revives dull skin.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'vitamin-c-collagen-facial',
    name: 'Vitamin C & Collagen Brightening Facial',
    category: 'Facials & Skin',
    durationMins: 65,
    price: 1650,
    description:
      'Targeted brightening treatment with stabilized Vitamin C serum, cryo-globe massage, and firming collagen mask to reduce dark spots and uneven tone.',
    loyaltyEligible: true,
  },
  {
    id: 'saffron-rose-glow-facial',
    name: 'Herbal Saffron & Rose Glow Facial',
    category: 'Facials & Skin',
    durationMins: 60,
    price: 950,
    description:
      'Gentle enzyme cleanse, steam exfoliation, saffron-rose botanical mask, and lymphatic facial massage for instant radiance.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'aromatherapy-calming-facial',
    name: 'Aromatherapy Sensitive-Skin Calming Facial',
    category: 'Facials & Skin',
    durationMins: 60,
    price: 1200,
    description:
      'Soothing chamomile, lavender, and rosehip botanical oil facial designed to calm redness, replenish barrier moisture, and relax facial tension.',
    loyaltyEligible: true,
  },
  {
    id: 'charcoal-acne-control-facial',
    name: 'Charcoal & Tea Tree Acne-Control Facial',
    category: 'Facials & Skin',
    durationMins: 55,
    price: 1100,
    description:
      'Activated bamboo charcoal detox, hygienic pore clearing, tea tree & niacinamide calming gel, and oil-balancing clay mask for blemish-prone skin.',
    loyaltyEligible: true,
  },
  {
    id: 'fruit-enzyme-facial',
    name: 'Papaya & Fruit Enzyme Glow Facial',
    category: 'Facials & Skin',
    durationMins: 50,
    price: 850,
    description:
      'Natural fruit AHA enzymatic polish to gently sweep away dullness, hydrate dry patches, and refresh skin between events.',
    loyaltyEligible: true,
  },
  {
    id: 'detan-cleanup-ritual',
    name: 'O3+ De-Tan & Pore Clarifying Cleanup',
    category: 'Facials & Skin',
    durationMins: 45,
    price: 750,
    description:
      'Removes sun tan, blackheads, and surface congestion while calming sensitive skin with cooling aloe serum.',
    loyaltyEligible: true,
  },
  {
    id: 'eyebrow-threading-offer',
    name: 'Eyebrow Threading (Special Offer)',
    category: 'Facials & Skin',
    durationMins: 15,
    price: 50,
    description:
      'Clean arch shaping with gentle organic cotton thread and soothing rosewater finish.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'upperlip-threading-offer',
    name: 'Upper Lips Threading (Special Offer)',
    category: 'Facials & Skin',
    durationMins: 10,
    price: 20,
    description:
      'Quick, gentle upper lip threading with calming aloe gel finish.',
    loyaltyEligible: true,
  },
  {
    id: 'full-arms-underarms-waxing',
    name: 'Full Arms & Underarms Waxing (Honey / Chocolate)',
    category: 'Facials & Skin',
    durationMins: 30,
    price: 350,
    description:
      'Hygienic single-use strip waxing with warm honey or soothing chocolate wax, finished with cooling aloe soothing gel.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'full-legs-waxing',
    name: 'Full Legs Waxing (Honey / Chocolate)',
    category: 'Facials & Skin',
    durationMins: 35,
    price: 450,
    description:
      'Gentle full-leg waxing for silky-smooth skin and minimal irritation, paired with calming post-wax lotion.',
    loyaltyEligible: true,
  },
  {
    id: 'half-legs-waxing',
    name: 'Half Legs Waxing (Honey / Chocolate)',
    category: 'Facials & Skin',
    durationMins: 25,
    price: 280,
    description:
      'Clean knee-down waxing using warm honey or chocolate wax for smooth, soft finish.',
    loyaltyEligible: true,
  },
  {
    id: 'underarms-rica-waxing',
    name: 'Underarms Rica Sensitive Waxing',
    category: 'Facials & Skin',
    durationMins: 15,
    price: 150,
    description:
      'Quick, gentle Italian Rica liposoluble wax designed for sensitive skin and clean, even-toned underarms.',
    loyaltyEligible: true,
  },
  {
    id: 'face-waxing-combo',
    name: 'Face Waxing — Upper Lip, Chin & Sideburns',
    category: 'Facials & Skin',
    durationMins: 20,
    price: 250,
    description:
      'Delicate bean and Rica sensitive facial wax formulated to remove fine peach fuzz cleanly with zero redness.',
    loyaltyEligible: true,
  },
  {
    id: 'rica-full-body-waxing',
    name: 'Rica Luxury Full Body Waxing (Arms, Legs & Underarms)',
    category: 'Facials & Skin',
    durationMins: 75,
    price: 1850,
    description:
      'Premium Italian Rica botanical-oil wax for sensitive skin across full arms, full legs, underarms, back, and midriff.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'straight-hair-cut-offer',
    name: 'Straight Hair Cutting — Any Length (Special Offer)',
    category: 'Hair & Scalp',
    durationMins: 30,
    price: 300,
    description:
      'Crisp, even straight haircut for short, medium, or long hair at one flat special-offer price.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'u-cut-hair-offer',
    name: 'U-Cut Hair Styling (Special Offer)',
    category: 'Hair & Scalp',
    durationMins: 40,
    price: 499,
    description:
      'Soft rounded U-shape haircut that adds natural movement and neat volume.',
    loyaltyEligible: true,
  },
  {
    id: 'v-cut-hair-offer',
    name: 'V-Cut Hair Styling (Special Offer)',
    category: 'Hair & Scalp',
    durationMins: 45,
    price: 550,
    description:
      'Tapered V-cut layering designed to frame the back and keep ends light and bouncy.',
    loyaltyEligible: true,
  },
  {
    id: 'butterfly-hair-cut',
    name: 'Butterfly Haircut & Feather Framing',
    category: 'Hair & Scalp',
    durationMins: 45,
    price: 699,
    description:
      'Voluminous face-framing butterfly layers with soft curtain bangs and bouncy round-brush blow-dry finish.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'layer-hair-cut',
    name: 'Multi-Layer / Step Haircut',
    category: 'Hair & Scalp',
    durationMins: 45,
    price: 599,
    description:
      'Flowing graduated layers customized to your hair texture and face shape for effortless movement and volume.',
    loyaltyEligible: true,
  },
  {
    id: 'silk-keratin-hair-spa',
    name: 'Deep Silk Keratin Hair Spa',
    category: 'Hair & Scalp',
    durationMins: 60,
    price: 1100,
    description:
      'Protein-rich nourishment mask, warm herbal oil scalp massage, and mist therapy to tame frizz and restore shine.',
    loyaltyEligible: true,
  },
  {
    id: 'hair-wash-conditioning',
    name: 'Refreshing Hair Wash & Conditioning Blow-Dry',
    category: 'Hair & Scalp',
    durationMins: 25,
    price: 350,
    description:
      'Gentle clarifying scalp cleanse, nourishing moisture conditioner, relaxing rinse, and smooth blast dry.',
    loyaltyEligible: true,
  },
  {
    id: 'herbal-head-massage',
    name: 'Herbal Oil Head Massage (Champi)',
    category: 'Hair & Scalp',
    durationMins: 30,
    price: 450,
    description:
      'Warm coconut, hibiscus, and bhringraj oil acupressure scalp massage to relieve tension and nourish hair roots.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'head-neck-shoulder-massage',
    name: 'Relaxing Head, Neck & Shoulder Massage',
    category: 'Hair & Scalp',
    durationMins: 40,
    price: 650,
    description:
      'Extended aromatic oil massage across crown, temples, neck, and upper shoulders for deep stress and headache relief.',
    loyaltyEligible: true,
  },
  {
    id: 'bridal-jasmine-hairstyle',
    name: 'Traditional Bridal Jada & Floral Styling',
    category: 'Hair & Scalp',
    durationMins: 60,
    price: 1400,
    description:
      'Structured bun or braided jada woven with fresh mallipoo jasmine and heirloom hair ornaments.',
    loyaltyEligible: true,
  },
  {
    id: 'party-soft-curls-waves',
    name: 'Party Soft Curls, Waves & Sleek Styling',
    category: 'Hair & Scalp',
    durationMins: 45,
    price: 650,
    description:
      'Heat-protected bouncy curls, beach waves, or glass-smooth straightening tailored for parties and festive outings.',
    loyaltyEligible: true,
  },
  {
    id: 'messy-bun-floral-updo',
    name: 'Reception Messy Bun & Braided Updo Hairstyle',
    category: 'Hair & Scalp',
    durationMins: 55,
    price: 950,
    description:
      'Textured chignon, braided half-up crown, or floral pin-set updo styled to hold securely through evening receptions.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'south-indian-poola-jada',
    name: 'Bridal Poola Jada & Temple Ornament Styling',
    category: 'Hair & Scalp',
    durationMins: 75,
    price: 1650,
    description:
      'Elaborate South Indian bridal braid dressed with fresh jasmine garlands, rose accents, and traditional jada billa.',
    loyaltyEligible: true,
  },
  {
    id: 'global-hair-colour-black',
    name: 'Hair Colouring — Natural Jet Black (Ammonia-Free)',
    category: 'Hair & Scalp',
    durationMins: 60,
    price: 1200,
    description:
      'Rich natural black global or root-to-tip coverage with conditioning gloss seal for 100% grey coverage and healthy shine.',
    loyaltyEligible: true,
  },
  {
    id: 'global-hair-colour-brown',
    name: 'Hair Colouring — Chocolate & Espresso Brown',
    category: 'Hair & Scalp',
    durationMins: 75,
    price: 1650,
    description:
      'Warm hazelnut, chocolate, or espresso brown global shade blended with bond-protecting serum for luminous dimension.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'global-hair-colour-burgundy',
    name: 'Hair Colouring — Rich Burgundy & Wine Glow',
    category: 'Hair & Scalp',
    durationMins: 90,
    price: 1950,
    description:
      'Vibrant deep burgundy global colour or dimensional streaks with moisture-lock colour care for radiant daylight sheen.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'classic-manicure-offer',
    name: 'Normal / Classic Manicure (Special Offer)',
    category: 'Hands, Feet & Mehndi',
    durationMins: 35,
    price: 550,
    description:
      'Essential nail shaping, cuticle care, soothing hand scrub, relaxing palm massage, and glossy natural or French polish.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'premium-manicure',
    name: 'Premium Spa Manicure',
    category: 'Hands, Feet & Mehndi',
    durationMins: 45,
    price: 850,
    description:
      'Mineral sea-salt hand soak, botanical exfoliation, hydrating cream wrap, extended forearm massage, and nail lacquer finish.',
    loyaltyEligible: true,
  },
  {
    id: 'luxury-manicure',
    name: 'Luxury Collagen & Paraffin Manicure',
    category: 'Hands, Feet & Mehndi',
    durationMins: 60,
    price: 1250,
    description:
      'Rose-milk crystal soak, sugar glow polish, warm paraffin & collagen hand therapy, hot towel wrap, and long-wear shine.',
    loyaltyEligible: true,
  },
  {
    id: 'classic-pedicure-offer',
    name: 'Normal / Classic Pedicure (Special Offer)',
    category: 'Hands, Feet & Mehndi',
    durationMins: 45,
    price: 699,
    description:
      'Warm herbal foot soak, heel smoothing, cuticle grooming, relaxing lower-leg massage, and nail polish.',
    loyaltyEligible: true,
  },
  {
    id: 'premium-pedicure',
    name: 'Premium Spa Pedicure',
    category: 'Hands, Feet & Mehndi',
    durationMins: 55,
    price: 1050,
    description:
      'Aromatic fizz bath, micro-heel exfoliation, botanical foot scrub, hydrating clay mask, extended calf massage, and polish.',
    loyaltyEligible: true,
  },
  {
    id: 'luxury-pedicure',
    name: 'Luxury Rose & Paraffin Pedicure',
    category: 'Hands, Feet & Mehndi',
    durationMins: 70,
    price: 1550,
    description:
      'Detox rose-petal soak, dead-skin renewal, warm paraffin wax therapy, hot towel reflexology foot massage, and glossy finish.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'gel-acrylic-nail-extensions',
    name: 'Gel & Acrylic Nail Extensions',
    category: 'Hands, Feet & Mehndi',
    durationMins: 75,
    price: 1650,
    description:
      'Custom almond, coffin, or square soft-gel/acrylic extensions with builder reinforcement and glossy solid or French tip polish.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'bridal-nail-art-extensions',
    name: 'Bridal Nail Extensions & Custom Nail Art',
    category: 'Hands, Feet & Mehndi',
    durationMins: 90,
    price: 2200,
    description:
      'Full extension set finished with pearl chrome, cat-eye shimmer, micro-stones, or bespoke bridal nail artistry.',
    loyaltyEligible: true,
  },
  {
    id: 'half-hand-mehndi',
    name: 'Half-Hand Festive Mehndi (Both Hands)',
    category: 'Hands, Feet & Mehndi',
    durationMins: 45,
    price: 550,
    description:
      'Intricate Arabic, floral, or mandala natural henna designs covering palms and wrists on both hands.',
    loyaltyEligible: true,
  },
  {
    id: 'full-hand-mehndi',
    name: 'Full-Hand Designer Mehndi (Up to Elbow)',
    category: 'Hands, Feet & Mehndi',
    durationMins: 75,
    price: 1100,
    description:
      'Detailed traditional and Indo-Arabic henna artistry extending from fingertips to elbows using organic Sojat henna.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'bridal-mehndi-art',
    name: 'Fine-Line Bridal Henna Mehndi (Full Hands & Feet)',
    category: 'Hands, Feet & Mehndi',
    durationMins: 120,
    price: 2200,
    description:
      '100% natural organic Sojat henna mixed with eucalyptus oil for deep stain across bridal palms, forearms, and feet.',
    loyaltyEligible: true,
  },
  {
    id: 'aromatherapy-full-body-massage',
    name: 'Aromatherapy Full Body Relaxation Massage',
    category: 'Massage & Wellness',
    durationMins: 60,
    price: 1800,
    description:
      'Warm essential oil full-body Swedish strokes designed to melt muscular tension, restore energy, and leave skin silky soft.',
    loyaltyEligible: true,
    featured: true,
  },
  {
    id: 'traditional-herbal-body-massage',
    name: 'Traditional Herbal Oil Body Massage',
    category: 'Massage & Wellness',
    durationMins: 60,
    price: 1600,
    description:
      'Warm Ayurvedic sesame and herbal-infused body massage promoting circulation, joint comfort, and deep relaxation.',
    loyaltyEligible: true,
  },
  {
    id: 'back-shoulder-relief-massage',
    name: 'Back, Neck & Shoulder De-Stress Massage',
    category: 'Massage & Wellness',
    durationMins: 40,
    price: 950,
    description:
      'Focused therapeutic massage targeting upper back stiffness, shoulder knots, and travel or work fatigue.',
    loyaltyEligible: true,
  },
  {
    id: 'foot-reflexology-massage',
    name: 'Soothing Foot & Calf Reflexology Massage',
    category: 'Massage & Wellness',
    durationMins: 30,
    price: 600,
    description:
      'Targeted sole pressure-point massage with warm herbal balm and hot towel compression to revive tired feet.',
    loyaltyEligible: true,
  },
];

export const LOYALTY_TIERS: LoyaltyTierInfo[] = [
  {
    id: 'welcome',
    name: 'Welcome Member',
    minStamps: 0,
    discountPercent: 0,
    perkSummary: 'Collect 1 stamp per visit · Unlock 10% off at Stamp 3',
  },
  {
    id: 'silver',
    name: 'Silver Glow',
    minStamps: 3,
    discountPercent: 10,
    perkSummary: '10% automatic loyalty discount on all eligible services',
  },
  {
    id: 'gold',
    name: 'Gold Radiance',
    minStamps: 6,
    discountPercent: 15,
    perkSummary: '15% automatic loyalty discount + priority festival slots',
  },
  {
    id: 'signature',
    name: 'Signature Reward Ready',
    minStamps: 8,
    discountPercent: 15,
    perkSummary: 'Free Herbal Glow Facial (₹950) or ₹500 off your next booking',
  },
];

export const TIME_SLOTS: string[] = [
  '10:00 AM',
  '11:15 AM',
  '12:30 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
  '06:30 PM',
];

export function resolveLoyaltyTier(stamps: number, rewardsAvailable: number): LoyaltyTierInfo {
  if (rewardsAvailable > 0 || stamps >= 8) {
    return LOYALTY_TIERS[3];
  }
  if (stamps >= 6) {
    return LOYALTY_TIERS[2];
  }
  if (stamps >= 3) {
    return LOYALTY_TIERS[1];
  }
  return LOYALTY_TIERS[0];
}

export function getNextMilestone(stamps: number): number {
  if (stamps < 3) return 3;
  if (stamps < 6) return 6;
  if (stamps < 8) return 8;
  return 8;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
