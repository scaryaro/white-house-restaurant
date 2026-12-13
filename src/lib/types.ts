export type Tag = 'veg' | 'spicy' | 'popular' | 'new' | 'chef';
export interface Choice { id: string; name: string; priceDeltaMinor: number }
export interface OptionGroup { id: string; name: string; required: boolean; minSelect: number; maxSelect: number; choices: Choice[] }
export interface MenuItem {
  id: string; categoryId: string; name: string; slug: string; description: string; priceMinor: number; imageUrl: string | null;
  isAvailable: boolean; isFeatured: boolean; tags: Tag[]; optionGroups: OptionGroup[];
}
export interface Category { id: string; name: string; slug: string; isActive: boolean; sortOrder: number; items: MenuItem[] }

export interface DayHours { closed: boolean; open: string; close: string }
export type Hours = Record<'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat', DayHours>;
export interface Settings {
  bank: { bankName: string; accountNumber: string; accountName: string; note: string };
  store: { isOpen: boolean; currency: string; locale: string; timezone: string; announcement: { enabled: boolean; text: string }; phone: string; whatsapp: string; email: string; address: string; prepMinutes: number };
  delivery: { deliveryEnabled: boolean; pickupEnabled: boolean; baseFeeMinor: number; freeAboveMinor: number | null; minOrderMinor: number; zones: { name: string; feeMinor: number }[] };
  hours: Hours;
  brand: { tagline: string; logoImage: string; heroImage: string; aboutImage: string };
  assistant: { enabled: boolean; name: string; tone: string; afterHoursMessage: string };
  whatsappUpdatesEnabled?: boolean;
  isOpenNow?: boolean;
}

export type OrderStatus = 'AWAITING_VERIFICATION' | 'CANCELLATION_REQUESTED' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'PAYMENT_REJECTED';
export interface TrackOrder {
  code: string; status: OrderStatus; fulfillment: 'DELIVERY' | 'PICKUP'; customerName: string; createdAt: string; scheduledFor: string | null;
  cancellationRequest: { state: 'PENDING' | 'APPROVED' | 'DECLINED'; reason: string | null; responseReason: string | null } | null;
  rejectionReason: string | null; subtotalMinor: number; deliveryFeeMinor: number; totalMinor: number;
  items: { name: string; quantity: number; lineTotalMinor: number; options: string[] }[]; timeline: { status: OrderStatus; at: string }[];
}
export interface OrderSummary {
  id: string; code: string; customerName: string; phone: string; fulfillment: 'DELIVERY' | 'PICKUP'; status: OrderStatus; totalMinor: number;
  createdAt: string; scheduledFor: string | null; deliveryZone: string | null; itemCount: number; proofStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | null; duplicateProof: boolean;
}
export interface OrderDetail extends Omit<OrderSummary, 'itemCount' | 'proofStatus' | 'duplicateProof'> {
  address: string | null; landmark: string | null; notes: string | null; internalNotes: string | null; rejectionReason: string | null; whatsappUpdates: boolean;
  subtotalMinor: number; deliveryFeeMinor: number;
  items: { id: string; itemName: string; quantity: number; unitPriceMinor: number; lineTotalMinor: number; note: string | null; selectedOptions: { groupName: string; name: string }[] }[];
  proofs: { id: string; status: 'PENDING' | 'APPROVED' | 'REJECTED'; mimeType: string; size: number; createdAt: string; reviewedAt: string | null; reviewedBy: string | null; url: string }[];
  events: { id: string; type: string; meta: { status?: OrderStatus; reason?: string } | null; createdAt: string; actor: string | null }[];
  duplicates: { id: string; code: string }[];
}
export type Role = 'OWNER' | 'MANAGER' | 'STAFF';
export interface AdminUser { id: string; name: string; email: string; role: Role }
