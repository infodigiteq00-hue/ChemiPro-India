export type OrderStatus = 'open' | 'partial' | 'closed';

export interface AuditInfo {
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface Dispatch {
  id: string;
  batchNo: string;
  quantityDispatched: number;
  dispatchDate: string;
  transportDetails?: string;
  invoiceRaised: boolean;
  pricingAsPerPO: boolean;
  actualPrice?: number;
  isPlanned?: boolean; // For scheduled dispatches not yet executed
  audit: AuditInfo;
}

export interface Order {
  id: string;
  poNumber: string;
  clientName: string;
  productName?: string;
  totalQuantity: number;
  orderDate: string;
  poRatePerKg: number;
  status: OrderStatus;
  dispatches: Dispatch[];
  scheduledDispatches?: Dispatch[]; // Planned future dispatches
  nextScheduledDate?: string;
  expectedNextOrderDate?: string; // Expected date for next order (for reminders)
  notes?: string;
  audit: AuditInfo;
}

export interface ClientHistory {
  clientName: string;
  contactEmail?: string;
  totalOrders: number;
  avgQuantity: number;
  avgPrice: number;
  avgInterval: number;
  lastOrderDate: string;
  predictedReorderDate: string;
  orders: Order[];
}

export interface Alert {
  id: string;
  type: 'price_mismatch' | 'overdue' | 'new_po_request' | 'partial_pending';
  severity: 'warning' | 'critical';
  message: string;
  poNumber: string;
  clientName: string;
  createdAt: string;
}