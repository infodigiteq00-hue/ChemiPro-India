import { Badge } from '@/components/ui/badge';
import { OrderStatus } from '@/types/order';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const statusConfig = {
    open: {
      label: 'Open',
      className: 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/20',
    },
    partial: {
      label: 'Partial',
      className: 'bg-warning/10 text-warning border-warning/20 hover:bg-warning/20',
    },
    closed: {
      label: 'Closed',
      className: 'bg-success/10 text-success border-success/20 hover:bg-success/20',
    },
  };

  const config = statusConfig[status];

  return (
    <Badge variant="outline" className={cn('font-medium', config.className, className)}>
      {config.label}
    </Badge>
  );
};
