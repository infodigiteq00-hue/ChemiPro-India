import { useState, useMemo, useEffect } from 'react';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { KPICards } from '@/components/dashboard/KPICards';
import { OrderFilters } from '@/components/dashboard/OrderFilters';
import { OrdersTable } from '@/components/dashboard/OrdersTable';
import { AlertsPanel } from '@/components/dashboard/AlertsPanel';
import { OrderDetailSheet } from '@/components/dashboard/OrderDetailSheet';
import { ClientHistoryDrawer } from '@/components/dashboard/ClientHistoryDrawer';
import { AddOrderDialog } from '@/components/dashboard/AddOrderDialog';
import { UpcomingDispatches } from '@/components/dashboard/UpcomingDispatches';
import ReorderPredictions from '@/components/dashboard/ReorderPredictions';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { computeOrderStats } from '@/lib/orderStats';
import { useDashboardData } from '@/hooks/useDashboardData';
import { Order, OrderStatus, Dispatch } from '@/types/order';
import { toast } from '@/hooks/use-toast';
import { EditOrderDialog } from '@/components/dashboard/EditOrderDialog';

const Index = () => {
  const {
    orders,
    clientHistories,
    activeAlerts,
    clients,
    isLoading,
    addOrder,
    updateOrder,
    deleteOrder,
    addDispatch,
    dismissAlert,
    createClient,
  } = useDashboardData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClient, setSelectedClient] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isOrderDetailOpen, setIsOrderDetailOpen] = useState(false);
  const [selectedClientForHistory, setSelectedClientForHistory] = useState<string | null>(null);
  const [isClientHistoryOpen, setIsClientHistoryOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    if (selectedOrder) {
      const updated = orders.find((o) => o.id === selectedOrder.id);
      if (updated) setSelectedOrder(updated);
    }
  }, [orders, selectedOrder?.id]);

  const stats = useMemo(() => computeOrderStats(orders, activeAlerts), [orders, activeAlerts]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        searchQuery === '' ||
        order.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.productName?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesClient = selectedClient === 'all' || order.clientName === selectedClient;
      const matchesStatus = selectedStatus === 'all' || order.status === selectedStatus;

      return matchesSearch && matchesClient && matchesStatus;
    });
  }, [orders, searchQuery, selectedClient, selectedStatus]);

  const hasActiveFilters = searchQuery !== '' || selectedClient !== 'all' || selectedStatus !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedClient('all');
    setSelectedStatus('all');
  };

  const handleSelectOrder = (order: Order) => {
    setSelectedOrder(order);
    setIsOrderDetailOpen(true);
  };

  const handleViewClientHistory = (clientName: string) => {
    setSelectedClientForHistory(clientName);
    setIsClientHistoryOpen(true);
    setIsOrderDetailOpen(false);
  };

  const handleDismissAlert = async (alertId: string) => {
    try {
      await dismissAlert(alertId);
    } catch {
      toast({
        title: 'Could not dismiss alert',
        description: 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleViewOrderFromAlert = (poNumber: string) => {
    const order = orders.find((o) => o.poNumber === poNumber);
    if (order) {
      handleSelectOrder(order);
    }
  };

  const handleAddOrder = async (newOrder: Order) => {
    try {
      await addOrder(newOrder);
    } catch {
      toast({
        title: 'Could not create order',
        description: 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrder(orderId);

      if (selectedOrder?.id === orderId) {
        setSelectedOrder(null);
        setIsOrderDetailOpen(false);
      }

      toast({
        title: 'Order deleted',
        description: 'The order has been deleted successfully',
      });
    } catch {
      toast({
        title: 'Could not delete order',
        description: 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleEditOrder = (order: Order) => {
    setEditingOrder(order);
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async (updatedOrder: Order) => {
    try {
      const saved = await updateOrder(updatedOrder);
      if (selectedOrder?.id === saved.id) {
        setSelectedOrder(saved);
      }
      setIsEditDialogOpen(false);
      setEditingOrder(null);
    } catch {
      toast({
        title: 'Could not update order',
        description: 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleAddDispatch = async (
    orderId: string,
    dispatch: Dispatch,
    expectedNextOrderDate?: string
  ) => {
    try {
      const updated = await addDispatch(orderId, dispatch, expectedNextOrderDate);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(updated);
      }
    } catch {
      toast({
        title: 'Could not add dispatch',
        description: 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const clientHistory = selectedClientForHistory
    ? clientHistories.find((c) => c.clientName === selectedClientForHistory) || null
    : null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading dashboard…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader
        alertCount={activeAlerts.filter((a) => a.severity === 'critical').length}
        alerts={activeAlerts}
        onDismissAlert={handleDismissAlert}
        onViewOrder={handleViewOrderFromAlert}
      />

      <main className="container mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        <KPICards stats={stats} orders={orders} alerts={activeAlerts} />

        <Tabs defaultValue="ongoing" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-auto p-1">
            <TabsTrigger value="ongoing" className="text-xs sm:text-sm px-2 py-2.5 whitespace-normal text-center leading-snug">
              Ongoing Business Activities
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="text-xs sm:text-sm px-2 py-2.5 whitespace-normal text-center leading-snug">
              Upcoming Business Activities
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ongoing" className="space-y-6 mt-6">
            <UpcomingDispatches orders={orders} onSelectOrder={handleSelectOrder} />

            <div className="space-y-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex-1 min-w-0 w-full">
                  <OrderFilters
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    selectedClient={selectedClient}
                    onClientChange={setSelectedClient}
                    selectedStatus={selectedStatus}
                    onStatusChange={setSelectedStatus}
                    clients={clients}
                    onClearFilters={handleClearFilters}
                    hasActiveFilters={hasActiveFilters}
                  />
                </div>
                <div className="shrink-0 w-full sm:w-auto">
                  <AddOrderDialog clients={clients} existingOrders={orders} onAddOrder={handleAddOrder} />
                </div>
              </div>
              <OrdersTable
                orders={filteredOrders}
                onSelectOrder={handleSelectOrder}
                onAddDispatch={handleAddDispatch}
                onEditOrder={handleEditOrder}
                onDeleteOrder={handleDeleteOrder}
                clients={clients}
              />
            </div>

            <AlertsPanel
              alerts={activeAlerts}
              onDismiss={handleDismissAlert}
              onViewOrder={handleViewOrderFromAlert}
            />
          </TabsContent>

          <TabsContent value="upcoming" className="space-y-6 mt-6">
            <ReorderPredictions
              clientHistories={clientHistories}
              onClientClick={handleViewClientHistory}
              onCreateClient={createClient}
            />
          </TabsContent>
        </Tabs>
      </main>

      <OrderDetailSheet
        order={selectedOrder}
        isOpen={isOrderDetailOpen}
        onClose={() => setIsOrderDetailOpen(false)}
        onViewClientHistory={handleViewClientHistory}
        onAddDispatch={handleAddDispatch}
      />

      <ClientHistoryDrawer
        client={clientHistory}
        isOpen={isClientHistoryOpen}
        onClose={() => setIsClientHistoryOpen(false)}
      />

      <EditOrderDialog
        order={editingOrder}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        clients={clients}
        existingOrders={orders}
        onSave={handleSaveEdit}
      />
    </div>
  );
};

export default Index;
