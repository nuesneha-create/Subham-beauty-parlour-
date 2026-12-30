export type ServiceCategory =
  | 'Bridal & Makeup'
  | 'Facials & Skin'
  | 'Hair & Scalp'
  | 'Hands, Feet & Mehndi'
  | 'Massage & Wellness';

export type PaymentOption = 'pre_booking' | 'after_visit';
export type PaymentMethod = 'upi' | 'card' | 'cash';
export type PaymentStatus = 'paid' | 'advance_paid' | 'pending_at_parlour';

export interface BeautyService {
  id: string;
  name: string;
  category: ServiceCategory;
  durationMins: number;
  price: number;
  description: string;
  loyaltyEligible: boolean;
  featured?: boolean;
}

export interface LoyaltyTierInfo {
  id: 'welcome' | 'silver' | 'gold' | 'signature';
  name: string;
  minStamps: number;
  discountPercent: number;
  perkSummary: string;
}

export interface LoyaltyVisitLog {
  id: string;
  date: string;
  note: string;
  stampsDelta: number;
}

export interface LoyaltyProfile {
  phone: string;
  name: string;
  stamps: number; // 0 to 8 in current card cycle
  totalVisits: number;
  rewardsAvailable: number;
  rewardsRedeemed: number;
  tier: LoyaltyTierInfo;
  nextMilestoneStamps: number;
  history: LoyaltyVisitLog[];
  updatedAt: string;
}

export interface BookingRecord {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  date: string;
  timeSlot: string;
  serviceIds: string[];
  serviceNames: string[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  rewardDiscountAmount: number;
  finalTotal: number;
  redeemedReward: boolean;
  paymentOption: PaymentOption;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  amountPaid: number;
  paymentReference?: string;
  assignedStaff?: string;
  notes: string;
  status: 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: ServiceCategory;
  image: string;
  serviceId: string;
  caption: string;
  technique: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendedServiceIds?: string[];
  suggestedNote?: string;
}
