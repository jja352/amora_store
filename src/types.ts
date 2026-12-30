export type AppView =
  | 'home'
  | 'catalog'
  | 'authors'
  | 'audiobooks'
  | 'flowers'
  | 'coffee'
  | 'gifts'
  | 'publish'
  | 'about'
  | 'contact'
  | 'admin'
  | 'sign-in'
  | 'sign-up'
  | 'sso-callback'
  | 'checkout'
  | 'account';

export interface Chapter {
  title: string;
  content: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  language: string;
  originalLanguage?: string;
  translationAvailable?: string;
  tradition?: string;
  genre: string;
  description: string;
  fullDescription?: string;
  priceUsd: number;
  dealPriceUsd?: number;
  hasFreeDownload: boolean;
  hasAudiobook: boolean;
  isPublicDomain?: boolean;
  audioDuration?: string;
  coverImage?: string;
  coverTone: string;
  coverInk: string;
  coverAccent: string;
  stock: number;
  pages: number;
  year?: number;
  publisher?: string;
  format: 'Paperback' | 'Hardcover' | 'Ebook' | string;
  featured: boolean;
  bestseller?: boolean;
  isCommunityWork?: boolean;
  chapters: Chapter[];
}

export type GiftCategory = 'Gift Box' | 'Bookmark' | 'Candle' | 'Journal' | 'Reading Tool';

export interface GiftItem {
  id: string;
  name: string;
  category: GiftCategory;
  description: string;
  priceUsd: number;
  dealPriceUsd?: number;
  stock: number;
  image?: string;
  accentTone: string;
  badgeText?: string;
}

export interface DealBundle {
  id: string;
  title: string;
  tagline: string;
  bookIds: string[];
  regularPriceUsd: number;
  bundlePriceUsd: number;
  active: boolean;
}

export type FlowerSizeOption = {
  label: 'Standard' | 'Deluxe' | 'Grand';
  stemsNote: string;
  priceDeltaUsd: number;
};

export type FlowerVisualMotif =
  | 'roses'
  | 'tulips'
  | 'sunflowers'
  | 'lilies'
  | 'orchids'
  | 'mixed'
  | 'dried'
  | 'box'
  | 'lavender'
  | 'peonies';

export interface FlowerProduct {
  id: string;
  name: string;
  category: string;
  flowerType: string;
  description: string;
  priceUsd: number;
  dealPriceUsd?: number;
  sizes: FlowerSizeOption[];
  stock: number;
  available: boolean;
  seasonal?: boolean;
  featured?: boolean;
  dimensions?: string;
  careInstructions: string;
  occasions: string[];
  image?: string;
  toneBg: string;
  toneAccent: string;
  visualMotif: FlowerVisualMotif;
  wrappingOptions: string[];
  ribbonColors: string[];
}

export type CoffeeVisualMotif =
  | 'latte'
  | 'espresso'
  | 'iced'
  | 'mocha'
  | 'matcha'
  | 'beans'
  | 'accessory'
  | 'box';

export interface CoffeeProduct {
  id: string;
  name: string;
  category: string;
  description: string;
  tastingNote: string;
  priceUsd: number;
  dealPriceUsd?: number;
  stock: number;
  available: boolean;
  seasonal?: boolean;
  featured?: boolean;
  isDrink: boolean;
  defaultTemp: 'Hot' | 'Iced' | 'Room';
  allowsIced: boolean;
  allowsMilk: boolean;
  allowsWhippedCream: boolean;
  image?: string;
  toneBg: string;
  toneAccent: string;
  visualMotif: CoffeeVisualMotif;
}

export interface PairedBundle {
  id: string;
  title: string;
  occasion: string;
  description: string;
  flowerId?: string;
  coffeeId?: string;
  bookId?: string;
  includesSummary: string[];
  regularPriceUsd: number;
  bundlePriceUsd: number;
  seasonal?: boolean;
  active: boolean;
  image?: string;
  toneBg: string;
  toneAccent: string;
}

export interface ReadingProgress {
  bookId: string;
  currentChapter: number;
  currentPage: number;
  totalPages: number;
  percent: number;
  bookmarks: number[];
  lastReadAt: string;
  fontSize: 'sm' | 'md' | 'lg';
  paperTone: 'paper' | 'sepia' | 'charcoal';
}

export interface AudioProgress {
  bookId: string;
  chapterIndex: number;
  rate: number;
  lastListenedAt: string;
}

export interface CartItem {
  id: string;
  type: 'book' | 'gift' | 'bundle' | 'flower' | 'coffee' | 'paired';
  refId: string;
  title: string;
  subtitle: string;
  unitPriceUsd: number;
  quantity: number;
  customizations?: string[];
  deliveryDate?: string;
  giftNote?: string;
}

export type ShippingMethod = 'standard' | 'express' | 'gift_wrapped';
export type OrderStatus =
  | 'Pending'
  | 'Awaiting Confirmation'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Dispatch'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Unpaid' | 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface OrderHistoryEntry {
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  note?: string;
  actor: 'customer' | 'admin' | 'ai' | 'system';
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city?: string;
  postalCode?: string;
  country: string;
  deliveryInstructions?: string;
  whatsappOptIn?: boolean;
  shippingMethod: ShippingMethod;
  shippingCostUsd: number;
  giftNote: string;
  paymentMethod: 'Card on File' | 'Cash on Delivery' | 'PayPal Express';
  paymentStatus?: PaymentStatus;
  items: CartItem[];
  subtotalUsd: number;
  totalUsd: number;
  status: OrderStatus;
  cancellationReason?: string;
  adminNotes?: string;
  statusHistory?: OrderHistoryEntry[];
  source?: 'website' | 'whatsapp_ai';
  userId?: string;
  idempotencyKey?: string;
  createdAt: string;
}

export type ConversationMode = 'ai' | 'human' | 'hybrid';
export type ConversationStatus = 'open' | 'resolved';
export type WhatsAppMessageSender = 'customer' | 'ai' | 'admin' | 'system';

export interface WhatsAppMessage {
  id: string;
  conversationId: string;
  sender: WhatsAppMessageSender;
  text: string;
  timestamp: string;
  channelMode?: 'live' | 'demo';
  deliveryStatus?: DeliveryLogStatus;
  externalMessageId?: string;
}

export interface WhatsAppConversation {
  id: string;
  phone: string;
  customerName: string;
  mode: ConversationMode;
  status: ConversationStatus;
  unreadCount: number;
  handoverRequested: boolean;
  linkedOrderNumbers: string[];
  lastInboundAt: string | null;
  updatedAt: string;
  messages: WhatsAppMessage[];
}

export type MessageTemplateKey =
  | 'order_received'
  | 'order_confirmed'
  | 'order_processing'
  | 'out_for_delivery'
  | 'order_delivered'
  | 'order_cancelled'
  | 'payment_confirmation';

export interface MessageTemplate {
  key: MessageTemplateKey;
  label: string;
  description: string;
  body: string;
  metaTemplateName: string;
  languageCode: string;
  enabled: boolean;
}

export type DeliveryLogStatus =
  | 'demo_preview'
  | 'queued'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed';

export interface DeliveryLogEntry {
  id: string;
  orderId?: string;
  orderNumber?: string;
  recipientPhone: string;
  templateKey?: MessageTemplateKey;
  messagePreview: string;
  channelMode: 'live' | 'demo';
  status: DeliveryLogStatus;
  externalMessageId?: string;
  attempts: number;
  errorDetail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportSettings {
  brandName: string;
  currencySymbol: string;
  aiEnabled: boolean;
  autoReplyEnabled: boolean;
  languageMode: 'auto' | 'en' | 'ur' | 'roman_ur';
  greeting: string;
  businessHours: string;
  deliveryPolicy: string;
  paymentPolicy: string;
  contactInfo: string;
  customInstructions: string;
  orderNotificationsEnabled: boolean;
  handoverKeywords: string[];
}

export interface WhatsAppApiStatus {
  mode: 'live' | 'demo';
  configured: {
    accessToken: boolean;
    phoneNumberId: boolean;
    businessAccountId: boolean;
    verifyToken: boolean;
    appSecret: boolean;
  };
  graphVersion: string;
  webhookPath: string;
}

export interface SupportOverview {
  totalOrders: number;
  awaitingConfirmation: number;
  confirmedOrders: number;
  processingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  messagesSent: number;
  messagesFailed: number;
  demoPreviews: number;
  unreadConversations: number;
  aiHandledConversations: number;
  humanHandledConversations: number;
}

export type SubmissionForm = 'Poem' | 'Short Story' | 'Essay' | 'Flash Fiction' | 'Book Excerpt';
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface WriterSubmission {
  id: string;
  title: string;
  penName: string;
  email: string;
  language: string;
  form: SubmissionForm;
  content: string;
  allowFreeDownload: boolean;
  status: SubmissionStatus;
  submittedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'error';
}
