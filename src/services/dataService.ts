import { supabase } from '@/lib/supabase';
import { AuditInfo, ClientHistory, Dispatch, Order, OrderStatus } from '@/types/order';

type DbProfile = { id: string; full_name: string };
type DbClient = {
  id: string;
  name: string;
  contact_email: string | null;
  product_name: string | null;
  avg_quantity: number | null;
  avg_price: number | null;
  avg_interval_days: number | null;
  last_order_date: string | null;
  predicted_reorder_date: string | null;
  total_orders: number;
};
type DbDispatch = {
  id: string;
  order_id: string;
  batch_no: string;
  quantity_dispatched: number;
  dispatch_date: string;
  transport_details: string | null;
  invoice_raised: boolean;
  pricing_as_per_po: boolean;
  actual_price: number | null;
  is_planned: boolean;
  created_by: string | null;
  created_at: string;
  updated_by: string | null;
  updated_at: string;
};
type DbOrder = {
  id: string;
  po_number: string;
  client_id: string;
  product_name: string | null;
  total_quantity: number;
  order_date: string;
  po_rate_per_kg: number;
  status: OrderStatus;
  notes: string | null;
  expected_next_order_date: string | null;
  next_scheduled_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_by: string | null;
  updated_at: string;
  clients: { name: string } | null;
  dispatches: DbDispatch[] | null;
};

const ORDER_SELECT = `
  *,
  clients ( name ),
  dispatches ( * )
`;

async function getProfileMap(): Promise<Map<string, string>> {
  const { data, error } = await supabase.from('profiles').select('id, full_name');
  if (error) throw error;
  return new Map((data as DbProfile[]).map((p) => [p.id, p.full_name || 'User']));
}

function toAudit(
  row: { created_by: string | null; created_at: string; updated_by?: string | null; updated_at?: string },
  profiles: Map<string, string>
): AuditInfo {
  return {
    createdBy: (row.created_by && profiles.get(row.created_by)) || 'System',
    createdAt: row.created_at,
    updatedBy: row.updated_by ? profiles.get(row.updated_by) : undefined,
    updatedAt: row.updated_at ?? undefined,
  };
}

function mapDispatch(row: DbDispatch, profiles: Map<string, string>): Dispatch {
  return {
    id: row.id,
    batchNo: row.batch_no,
    quantityDispatched: Number(row.quantity_dispatched),
    dispatchDate: row.dispatch_date,
    transportDetails: row.transport_details ?? undefined,
    invoiceRaised: row.invoice_raised,
    pricingAsPerPO: row.pricing_as_per_po,
    actualPrice: row.actual_price != null ? Number(row.actual_price) : undefined,
    isPlanned: row.is_planned,
    audit: toAudit(row, profiles),
  };
}

function mapOrder(row: DbOrder, profiles: Map<string, string>): Order {
  const allDispatches = (row.dispatches ?? []).map((d) => mapDispatch(d, profiles));
  const dispatches = allDispatches.filter((d) => !d.isPlanned);
  const scheduledDispatches = allDispatches.filter((d) => d.isPlanned);

  return {
    id: row.id,
    poNumber: row.po_number,
    clientName: row.clients?.name ?? 'Unknown',
    productName: row.product_name ?? undefined,
    totalQuantity: Number(row.total_quantity),
    orderDate: row.order_date,
    poRatePerKg: Number(row.po_rate_per_kg),
    status: row.status,
    dispatches,
    scheduledDispatches: scheduledDispatches.length > 0 ? scheduledDispatches : undefined,
    nextScheduledDate: row.next_scheduled_date ?? undefined,
    expectedNextOrderDate: row.expected_next_order_date ?? undefined,
    notes: row.notes ?? undefined,
    audit: toAudit(row, profiles),
  };
}

function mapClientHistory(client: DbClient, orders: Order[]): ClientHistory {
  return {
    clientName: client.name,
    contactEmail: client.contact_email ?? undefined,
    totalOrders: client.total_orders,
    avgQuantity: Number(client.avg_quantity) || 0,
    avgPrice: Number(client.avg_price) || 0,
    avgInterval: client.avg_interval_days ?? 0,
    lastOrderDate: client.last_order_date ?? '',
    predictedReorderDate: client.predicted_reorder_date ?? '',
    orders: orders.filter((o) => o.clientName === client.name),
  };
}

async function getCurrentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function fetchOrders(): Promise<Order[]> {
  const [profiles, ordersResult] = await Promise.all([
    getProfileMap(),
    supabase.from('orders').select(ORDER_SELECT).order('order_date', { ascending: false }),
  ]);

  if (ordersResult.error) throw ordersResult.error;
  return (ordersResult.data as DbOrder[]).map((row) => mapOrder(row, profiles));
}

export async function fetchClientHistories(orders: Order[]): Promise<ClientHistory[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('predicted_reorder_date', { ascending: true });

  if (error) throw error;
  return (data as DbClient[]).map((client) => mapClientHistory(client, orders));
}

export async function fetchClientNames(): Promise<string[]> {
  const { data, error } = await supabase.from('clients').select('name').order('name');
  if (error) throw error;
  return (data as { name: string }[]).map((c) => c.name);
}

export async function fetchDismissedAlertKeys(): Promise<string[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from('alert_dismissals')
    .select('alert_key')
    .eq('user_id', userId);

  if (error) throw error;
  return (data as { alert_key: string }[]).map((d) => d.alert_key);
}

async function ensureClient(name: string, productName?: string): Promise<string> {
  const { data: existing, error: findError } = await supabase
    .from('clients')
    .select('id')
    .eq('name', name)
    .maybeSingle();

  if (findError) throw findError;
  if (existing) return existing.id;

  const { data: created, error: createError } = await supabase
    .from('clients')
    .insert({
      name,
      product_name: productName ?? null,
      total_orders: 0,
    })
    .select('id')
    .single();

  if (createError) throw createError;
  return created.id;
}

async function insertPlannedDispatches(orderId: string, dispatches: Dispatch[]): Promise<void> {
  if (dispatches.length === 0) return;

  const userId = await getCurrentUserId();
  const rows = dispatches.map((d) => ({
    order_id: orderId,
    batch_no: d.batchNo,
    quantity_dispatched: d.quantityDispatched,
    dispatch_date: d.dispatchDate,
    invoice_raised: d.invoiceRaised,
    pricing_as_per_po: d.pricingAsPerPO,
    actual_price: d.actualPrice ?? null,
    is_planned: true,
    created_by: userId,
  }));

  const { error } = await supabase.from('dispatches').insert(rows);
  if (error) throw error;
}

export async function createOrder(order: Order): Promise<Order> {
  const userId = await getCurrentUserId();
  const clientId = await ensureClient(order.clientName, order.productName);

  const { data, error } = await supabase
    .from('orders')
    .insert({
      po_number: order.poNumber,
      client_id: clientId,
      product_name: order.productName ?? null,
      total_quantity: order.totalQuantity,
      order_date: order.orderDate,
      po_rate_per_kg: order.poRatePerKg,
      status: order.status,
      notes: order.notes ?? null,
      next_scheduled_date: order.nextScheduledDate ?? null,
      created_by: userId,
    })
    .select('id')
    .single();

  if (error) throw error;

  if (order.scheduledDispatches?.length) {
    await insertPlannedDispatches(data.id, order.scheduledDispatches);
  }

  const orders = await fetchOrders();
  const created = orders.find((o) => o.id === data.id);
  if (!created) throw new Error('Failed to load created order');
  return created;
}

export async function updateOrder(order: Order): Promise<Order> {
  const userId = await getCurrentUserId();
  const clientId = await ensureClient(order.clientName, order.productName);

  const { error: updateError } = await supabase
    .from('orders')
    .update({
      po_number: order.poNumber,
      client_id: clientId,
      product_name: order.productName ?? null,
      total_quantity: order.totalQuantity,
      order_date: order.orderDate,
      po_rate_per_kg: order.poRatePerKg,
      status: order.status,
      notes: order.notes ?? null,
      next_scheduled_date: order.nextScheduledDate ?? null,
      updated_by: userId,
    })
    .eq('id', order.id);

  if (updateError) throw updateError;

  const { error: deleteError } = await supabase
    .from('dispatches')
    .delete()
    .eq('order_id', order.id)
    .eq('is_planned', true);

  if (deleteError) throw deleteError;

  if (order.scheduledDispatches?.length) {
    await insertPlannedDispatches(order.id, order.scheduledDispatches);
  }

  const orders = await fetchOrders();
  const updated = orders.find((o) => o.id === order.id);
  if (!updated) throw new Error('Failed to load updated order');
  return updated;
}

export async function deleteOrder(orderId: string): Promise<void> {
  const { error } = await supabase.from('orders').delete().eq('id', orderId);
  if (error) throw error;
}

export async function addDispatch(
  orderId: string,
  dispatch: Dispatch,
  expectedNextOrderDate?: string
): Promise<Order> {
  const userId = await getCurrentUserId();

  const { error: insertError } = await supabase.from('dispatches').insert({
    order_id: orderId,
    batch_no: dispatch.batchNo,
    quantity_dispatched: dispatch.quantityDispatched,
    dispatch_date: dispatch.dispatchDate,
    transport_details: dispatch.transportDetails ?? null,
    invoice_raised: dispatch.invoiceRaised,
    pricing_as_per_po: dispatch.pricingAsPerPO,
    actual_price: dispatch.actualPrice ?? null,
    is_planned: false,
    created_by: userId,
  });

  if (insertError) throw insertError;

  const orders = await fetchOrders();
  const order = orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Order not found after dispatch');

  const totalDispatched = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
  const newStatus: OrderStatus =
    totalDispatched >= order.totalQuantity ? 'closed' : 'partial';

  const { error: updateError } = await supabase
    .from('orders')
    .update({
      status: newStatus,
      expected_next_order_date: expectedNextOrderDate ?? order.expectedNextOrderDate ?? null,
      updated_by: userId,
    })
    .eq('id', orderId);

  if (updateError) throw updateError;

  const refreshed = await fetchOrders();
  const updated = refreshed.find((o) => o.id === orderId);
  if (!updated) throw new Error('Failed to load order after dispatch');
  return updated;
}

export async function dismissAlert(alertKey: string): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Not authenticated');

  const { error } = await supabase.from('alert_dismissals').upsert(
    { user_id: userId, alert_key: alertKey },
    { onConflict: 'user_id,alert_key' }
  );

  if (error) throw error;
}

export interface NewClientInput {
  clientName: string;
  contactEmail?: string;
  productName: string;
  avgQuantity: number;
  avgPrice: number;
  avgInterval: number;
  lastOrderDate: string;
  predictedReorderDate: string;
}

export async function createClient(input: NewClientInput): Promise<void> {
  const { error } = await supabase.from('clients').insert({
    name: input.clientName,
    contact_email: input.contactEmail?.trim() || null,
    product_name: input.productName,
    avg_quantity: input.avgQuantity,
    avg_price: input.avgPrice,
    avg_interval_days: input.avgInterval,
    last_order_date: input.lastOrderDate,
    predicted_reorder_date: input.predictedReorderDate,
    total_orders: 0,
  });

  if (error) throw error;
}
