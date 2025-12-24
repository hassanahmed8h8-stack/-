
export enum OrderStatus {
  Pending = 'قيد التنفيذ',
  Completed = 'مكتمل',
  Cancelled = 'ملغي',
  Replacement = 'استبدال',
  NotReceived = 'غير مستلم',
  ProductIssue = 'مشكلة معينة في المنتج',
  Damaged = 'ضرر في المنتج'
}

export interface Order {
  id: number;
  customerName: string;
  customerUsername?: string;
  customerPhone?: string;
  product: string;
  price: number;
  salesPlatform: string;
  productDuration: string;
  productWarranty: string;
  paymentMethod: string;
  expirationDate?: string;
  status: OrderStatus;
  date: string;
  province: string;
  deliveryFee?: number;
  region?: string;
  isDeleted?: boolean;
  isExpirationNotified?: boolean;
}

export interface OrderFormData {
  customerName: string;
  customerUsername: string;
  customerPhone: string;
  product: string;
  price: number;
  salesPlatform: string;
  productDuration: string;
  productWarranty: string;
  paymentMethod: string;
  expirationDate?: string;
  province: string;
  deliveryFee?: number;
  region?: string;
}

export interface Settings {
  theme: 'light' | 'dark';
  primaryColor: string;
  logoUrl: string;
  storeName: string;
  telegramToken: string;
  telegramChatId: string;
  telegramMessageFormat: string;
  backgroundType: 'gradient' | 'image' | 'video';
  backgroundMediaUrl: string;
}

export interface EditLimitState {
  count: number;
  lastResetTimestamp: number | null;
}

export interface User {
  username: string;
  password: string;
  isCodeUser?: boolean;
}
