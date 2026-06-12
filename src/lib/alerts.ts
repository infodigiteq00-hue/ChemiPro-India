import { addDays, differenceInDays, format, parseISO } from 'date-fns';
import { Alert, Order } from '@/types/order';

const isoDay = (date: Date) => format(date, 'yyyy-MM-dd');

export function computeAlerts(orders: Order[]): Alert[] {
  const alerts: Alert[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const order of orders) {
    if (order.status === 'closed') continue;

    const dispatchedQty = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
    const pendingQty = order.totalQuantity - dispatchedQty;

    for (const dispatch of order.dispatches) {
      if (!dispatch.pricingAsPerPO && dispatch.actualPrice != null) {
        alerts.push({
          id: `price-${order.id}-${dispatch.id}`,
          type: 'price_mismatch',
          severity: 'critical',
          message: `Batch ${dispatch.batchNo} dispatched at ₹${dispatch.actualPrice}/kg instead of PO rate ₹${order.poRatePerKg}/kg`,
          poNumber: order.poNumber,
          clientName: order.clientName,
          createdAt: dispatch.dispatchDate,
        });
      }
    }

    const overduePlanned = (order.scheduledDispatches ?? []).filter((d) => {
      const dispatchDate = parseISO(d.dispatchDate);
      dispatchDate.setHours(0, 0, 0, 0);
      return dispatchDate < today;
    });

    if (overduePlanned.length > 0) {
      const overdueQty = overduePlanned.reduce((sum, d) => sum + d.quantityDispatched, 0);
      alerts.push({
        id: `overdue-${order.id}`,
        type: 'overdue',
        severity: 'critical',
        message: `Next scheduled dispatch is overdue — ${overdueQty}T still planned on ${order.poNumber}`,
        poNumber: order.poNumber,
        clientName: order.clientName,
        createdAt: isoDay(today),
      });
    } else if (order.nextScheduledDate) {
      const nextDate = parseISO(order.nextScheduledDate);
      nextDate.setHours(0, 0, 0, 0);
      if (nextDate < today && pendingQty > 0) {
        alerts.push({
          id: `overdue-${order.id}`,
          type: 'overdue',
          severity: 'critical',
          message: `No dispatch on schedule. ${pendingQty}T still pending from PO`,
          poNumber: order.poNumber,
          clientName: order.clientName,
          createdAt: isoDay(today),
        });
      }
    }

    if (pendingQty > 0 && order.nextScheduledDate) {
      const nextDate = parseISO(order.nextScheduledDate);
      const daysUntil = differenceInDays(nextDate, today);
      if (daysUntil >= 0 && daysUntil <= 45) {
        alerts.push({
          id: `partial-${order.id}`,
          type: 'partial_pending',
          severity: 'warning',
          message: `Pending ${pendingQty}T from PO — due by ${format(nextDate, 'MMM d')}`,
          poNumber: order.poNumber,
          clientName: order.clientName,
          createdAt: isoDay(today),
        });
      }
    }
  }

  const openByClient = new Map<string, Order[]>();
  for (const order of orders.filter((o) => o.status !== 'closed')) {
    const key = order.clientName;
    openByClient.set(key, [...(openByClient.get(key) ?? []), order]);
  }

  for (const [clientName, clientOrders] of openByClient) {
    if (clientOrders.length < 2) continue;
    const rates = [...new Set(clientOrders.map((o) => o.poRatePerKg))];
    if (rates.length > 1) {
      const primary = clientOrders[0];
      alerts.push({
        id: `new-po-${clientName}`,
        type: 'new_po_request',
        severity: 'warning',
        message: `Client has multiple open POs at different rates while earlier POs remain open`,
        poNumber: primary.poNumber,
        clientName,
        createdAt: isoDay(addDays(today, -2)),
      });
    }
  }

  return alerts;
}
