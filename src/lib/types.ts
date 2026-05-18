
export interface CustomerRate {
  name: string;
}

export interface Sale {
  id: string;
  date: string;
  customerName: string;
  productName: string;
  invoiceNumber?: string;
  poNumber?: string;
  quantity: number;
  costPerUnit: number;
  salePricePerUnit: number;
  isNonGst?: boolean;
  profitExclGST: number;
  profitInclGST: number;
  grossMargin?: number;
  netMargin?: number;
  isPaid: boolean;
  paidDate?: string;
  isLoss?: boolean;
  dmNumber?: number;
  amountReceived?: number;
  whtAmount?: number;
  userId?: string;
}

export interface Expense {
  id: string;
  date: string;
  description: string;
  amount: number;
  bank: string;
  isLoan?: boolean;
  userId?: string;
}

export interface InventoryItem {
  id: string;
  date: string;
  productName: string;
  quantity: number;
  costPerUnit: number;
}

export interface Purchase {
  id: string;
  date: string;
  vendorName: string;
  productName: string;
  dcNumber?: string;
  quantity: number;
  costPerUnit: number;
  isNonGst?: boolean;
  totalCostExclGST: number;
  totalCostInclGST: number;
  isPaid: boolean;
  userId?: string;
}

export interface SupplierPayment {
  id: string;
  date: string;
  vendorName: string;
  amount: number;
  userId?: string;
}

export interface CustomerPayment {
  id: string;
  date: string;
  customerName: string;
  amount: number;
  userId?: string;
}

export interface LoanPayment {
  id: string;
  date: string;
  description: string;
  amount: number;
  userId?: string;
}

export interface Indenting {
  id: string;
  date: string;
  invoiceNumber: string; // L.C/Invoice N.O
  piNumber: string;      // P.O/P.I N.O
  vendorName: string;
  customerName: string;
  productName: string;
  quantity: number;
  costPerUnit: number;
  salePricePerUnit: number;
  commissionPerUnit: number;
  isPaid: boolean;
  userId?: string;
}

export interface IndentingPayment {
  id: string;
  date: string;
  vendorName: string;
  amount: number;
  userId?: string;
}

export interface Asset {
  id: string;
  date: string;
  type: string;
  bank: string;
  amount: number;
  isRedeemed: boolean;
  redeemedAmount?: number;
  redeemedDate?: string;
  gainLoss?: number;
  isProfit?: boolean;
  userId?: string;
}

export const GST_RATE = 0.18;

export const DEFAULT_BANK_OPTIONS = [
  "UBL",
  "Alfalah"
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Salaries",
  "Fuel",
  "Maintenance",
  "Charity",
  "FBR",
  "App Maintenance",
  "Delivery",
  "Subscriptions",
  "Loan"
];

export const DEFAULT_ASSET_TYPES = [
  "Real Estate",
  "Vehicle",
  "Office Equipment",
  "Machinery",
  "Investment"
];

export const DEFAULT_CUSTOMERS: CustomerRate[] = [
  { name: "Cash Customer" }
];

export const DEFAULT_PRODUCTS = [
  "General Item"
];

export const DEFAULT_VENDORS = [
  "General Vendor"
];
