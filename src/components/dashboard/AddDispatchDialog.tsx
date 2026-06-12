import { useState } from 'react';
import { Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Order, Dispatch } from '@/types/order';
import { toast } from '@/hooks/use-toast';

interface AddDispatchDialogProps {
  order: Order;
  onAddDispatch: (orderId: string, dispatch: Dispatch, expectedNextOrderDate?: string) => void;
  trigger?: React.ReactNode;
}

export const AddDispatchDialog = ({ order, onAddDispatch, trigger }: AddDispatchDialogProps) => {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    batchNo: '',
    quantityDispatched: '',
    dispatchDate: new Date().toISOString().split('T')[0],
    transportDetails: '',
    invoiceRaised: false,
    pricingAsPerPO: true,
    actualPrice: '',
    expectedNextOrderDate: '',
  });

  const dispatchedQty = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
  const remainingQty = order.totalQuantity - dispatchedQty;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.batchNo || !formData.quantityDispatched || !formData.dispatchDate) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const qty = parseFloat(formData.quantityDispatched);
    if (qty > remainingQty) {
      toast({
        title: "Quantity exceeds remaining",
        description: `Only ${remainingQty}T remaining in this PO`,
        variant: "destructive",
      });
      return;
    }

    const newDispatch: Dispatch = {
      id: `dispatch-${Date.now()}`,
      batchNo: formData.batchNo,
      quantityDispatched: qty,
      dispatchDate: formData.dispatchDate,
      transportDetails: formData.transportDetails || undefined,
      invoiceRaised: formData.invoiceRaised,
      pricingAsPerPO: formData.pricingAsPerPO,
      actualPrice: !formData.pricingAsPerPO && formData.actualPrice 
        ? parseFloat(formData.actualPrice) 
        : undefined,
      audit: {
        createdBy: 'Current User',
        createdAt: new Date().toISOString(),
      },
    };

    onAddDispatch(
      order.id, 
      newDispatch, 
      formData.expectedNextOrderDate || undefined
    );
    setOpen(false);
    setFormData({
      batchNo: '',
      quantityDispatched: '',
      dispatchDate: new Date().toISOString().split('T')[0],
      transportDetails: '',
      invoiceRaised: false,
      pricingAsPerPO: true,
      actualPrice: '',
      expectedNextOrderDate: '',
    });
    
    toast({
      title: "Dispatch added!",
      description: `Batch ${formData.batchNo} recorded for ${order.poNumber}`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1">
            <Truck className="h-3 w-3" />
            Add Dispatch
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="text-xl">Add Dispatch to {order.poNumber}</DialogTitle>
          <DialogDescription>
            {order.clientName} • {remainingQty}T remaining of {order.totalQuantity}T
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="batchNo">Batch Number *</Label>
              <Input
                id="batchNo"
                placeholder="B009"
                value={formData.batchNo}
                onChange={(e) => setFormData({ ...formData, batchNo: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dispatchDate">Dispatch Date *</Label>
              <Input
                id="dispatchDate"
                type="date"
                value={formData.dispatchDate}
                onChange={(e) => setFormData({ ...formData, dispatchDate: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantityDispatched">Quantity (Tons) *</Label>
            <Input
              id="quantityDispatched"
              type="number"
              placeholder={`Max ${remainingQty}`}
              max={remainingQty}
              value={formData.quantityDispatched}
              onChange={(e) => setFormData({ ...formData, quantityDispatched: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Remaining: {remainingQty}T • PO Rate: ₹{order.poRatePerKg}/kg
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transportDetails">Transport Details</Label>
            <Input
              id="transportDetails"
              placeholder="Vehicle/transporter info"
              value={formData.transportDetails}
              onChange={(e) => setFormData({ ...formData, transportDetails: e.target.value })}
            />
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="invoiceRaised"
                checked={formData.invoiceRaised}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, invoiceRaised: checked as boolean })
                }
              />
              <Label htmlFor="invoiceRaised" className="text-sm font-normal">
                Invoice Raised
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="pricingAsPerPO"
                checked={formData.pricingAsPerPO}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, pricingAsPerPO: checked as boolean })
                }
              />
              <Label htmlFor="pricingAsPerPO" className="text-sm font-normal">
                Pricing as per PO
              </Label>
            </div>
          </div>

          {!formData.pricingAsPerPO && (
            <div className="space-y-2 p-3 bg-warning/10 rounded-lg border border-warning/30">
              <Label htmlFor="actualPrice" className="text-warning">Actual Price (₹/kg) *</Label>
              <Input
                id="actualPrice"
                type="number"
                placeholder="Enter actual rate"
                value={formData.actualPrice}
                onChange={(e) => setFormData({ ...formData, actualPrice: e.target.value })}
                className="border-warning/50"
              />
              <p className="text-xs text-warning">
                ⚠️ This will create a price mismatch alert
              </p>
            </div>
          )}

          <div className="space-y-2 p-3 bg-primary/5 rounded-lg border border-primary/20">
            <Label htmlFor="expectedNextOrderDate" className="text-sm font-medium">
              Expected Date for Next Order
            </Label>
            <Input
              id="expectedNextOrderDate"
              type="date"
              value={formData.expectedNextOrderDate}
              onChange={(e) => setFormData({ ...formData, expectedNextOrderDate: e.target.value })}
              className="border-primary/30"
            />
            <p className="text-xs text-muted-foreground">
              This date will be used for reminders in upcoming business activities
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="gradient-success text-success-foreground">
              Record Dispatch
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};