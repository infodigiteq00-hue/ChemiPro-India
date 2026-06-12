import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { computeAlerts } from '@/lib/alerts';
import { getClientNames } from '@/lib/orderStats';
import { useAuth } from '@/providers/AuthProvider';
import {
  addDispatch,
  createClient,
  createOrder,
  deleteOrder,
  dismissAlert,
  fetchClientHistories,
  fetchClientNames,
  fetchDismissedAlertKeys,
  fetchOrders,
  updateOrder,
  type NewClientInput,
} from '@/services/dataService';
import { ClientHistory, Dispatch, Order } from '@/types/order';

export function useDashboardData() {
  const { session, isReady } = useAuth();
  const queryClient = useQueryClient();
  const [localDismissedAlerts, setLocalDismissedAlerts] = useState<string[]>([]);
  const enabled = isReady && !!session;

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
    enabled,
  });

  const clientNamesQuery = useQuery({
    queryKey: ['clientNames'],
    queryFn: fetchClientNames,
    enabled,
  });

  const clientHistoriesQuery = useQuery({
    queryKey: ['clientHistories', ordersQuery.data?.length ?? 0],
    queryFn: () => fetchClientHistories(ordersQuery.data ?? []),
    enabled: enabled && ordersQuery.isSuccess,
  });

  const dismissedQuery = useQuery({
    queryKey: ['alertDismissals'],
    queryFn: fetchDismissedAlertKeys,
    enabled: enabled && !!session,
  });

  const orders = ordersQuery.data ?? [];
  const clientHistories = clientHistoriesQuery.data ?? [];
  const dismissedAlerts = session
    ? (dismissedQuery.data ?? [])
    : localDismissedAlerts;

  const alertCatalog = useMemo(() => computeAlerts(orders), [orders]);
  const activeAlerts = useMemo(
    () => alertCatalog.filter((alert) => !dismissedAlerts.includes(alert.id)),
    [alertCatalog, dismissedAlerts]
  );

  const clients = useMemo(
    () => getClientNames(orders, clientNamesQuery.data ?? []),
    [orders, clientNamesQuery.data]
  );

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['clientHistories'] });
    queryClient.invalidateQueries({ queryKey: ['clientNames'] });
  };

  const addOrderMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: invalidateAll,
  });

  const updateOrderMutation = useMutation({
    mutationFn: updateOrder,
    onSuccess: invalidateAll,
  });

  const deleteOrderMutation = useMutation({
    mutationFn: deleteOrder,
    onSuccess: invalidateAll,
  });

  const addDispatchMutation = useMutation({
    mutationFn: ({
      orderId,
      dispatch,
      expectedNextOrderDate,
    }: {
      orderId: string;
      dispatch: Dispatch;
      expectedNextOrderDate?: string;
    }) => addDispatch(orderId, dispatch, expectedNextOrderDate),
    onSuccess: invalidateAll,
  });

  const dismissAlertMutation = useMutation({
    mutationFn: async (alertId: string) => {
      if (session) {
        await dismissAlert(alertId);
      } else {
        setLocalDismissedAlerts((prev) =>
          prev.includes(alertId) ? prev : [...prev, alertId]
        );
      }
    },
    onSuccess: () => {
      if (session) {
        queryClient.invalidateQueries({ queryKey: ['alertDismissals'] });
      }
    },
  });

  const createClientMutation = useMutation({
    mutationFn: (input: NewClientInput) => createClient(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clientHistories'] });
      queryClient.invalidateQueries({ queryKey: ['clientNames'] });
    },
  });

  return {
    orders,
    clientHistories,
    alertCatalog,
    activeAlerts,
    dismissedAlerts,
    clients,
    isLoading: !isReady || ordersQuery.isLoading,
    isError: ordersQuery.isError,
    addOrder: (order: Order) => addOrderMutation.mutateAsync(order),
    updateOrder: (order: Order) => updateOrderMutation.mutateAsync(order),
    deleteOrder: (orderId: string) => deleteOrderMutation.mutateAsync(orderId),
    addDispatch: (orderId: string, dispatch: Dispatch, expectedNextOrderDate?: string) =>
      addDispatchMutation.mutateAsync({ orderId, dispatch, expectedNextOrderDate }),
    dismissAlert: (alertId: string) => dismissAlertMutation.mutateAsync(alertId),
    createClient: (input: NewClientInput) => createClientMutation.mutateAsync(input),
    refetch: invalidateAll,
  };
}

export function useClientForecastData() {
  const dashboard = useDashboardData();
  return {
    clientHistories: dashboard.clientHistories,
    isLoading: dashboard.isLoading,
    createClient: dashboard.createClient,
  };
}
