import { Alert, Order } from '@/types/order';

export const getClientNames = (orders: Order[], baseClients: string[] = []): string[] => {
  const fromOrders = orders.map((o) => o.clientName);
  return [...new Set([...baseClients, ...fromOrders])];
};

export const computeOrderStats = (orders: Order[], activeAlerts: Alert[]) => {
  const openOrders = orders.filter((o) => o.status === 'open').length;
  const partialOrders = orders.filter((o) => o.status === 'partial').length;
  const closedOrders = orders.filter((o) => o.status === 'closed').length;

  const totalPendingQty = orders
    .filter((o) => o.status !== 'closed')
    .reduce((acc, order) => {
      const dispatched = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
      return acc + (order.totalQuantity - dispatched);
    }, 0);

  const totalValue = orders
    .filter((o) => o.status !== 'closed')
    .reduce((acc, order) => {
      const dispatched = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
      const pending = order.totalQuantity - dispatched;
      return acc + pending * order.poRatePerKg * 1000;
    }, 0);

  return {
    openOrders,
    partialOrders,
    closedOrders,
    totalPendingQty,
    totalValue,
    activeAlerts: activeAlerts.filter((a) => a.severity === 'critical').length,
  };
};
