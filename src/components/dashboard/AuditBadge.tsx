import { User, Clock } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AuditInfo } from '@/types/order';

interface AuditBadgeProps {
  audit: AuditInfo;
  compact?: boolean;
}

export const AuditBadge = ({ audit, compact = false }: AuditBadgeProps) => {
  const displayInfo = audit.updatedBy 
    ? { user: audit.updatedBy, date: audit.updatedAt!, action: 'Updated' }
    : { user: audit.createdBy, date: audit.createdAt, action: 'Created' };

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1 text-xs text-muted-foreground cursor-help">
              <User className="h-3 w-3" />
              <span className="truncate max-w-[80px]">{displayInfo.user.split(' ')[0]}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <div className="space-y-1">
              <p className="font-medium">{displayInfo.action} by {displayInfo.user}</p>
              <p className="text-xs text-muted-foreground">
                {format(parseISO(displayInfo.date), 'dd MMM yyyy, hh:mm a')}
              </p>
              {audit.updatedBy && (
                <p className="text-xs text-muted-foreground border-t pt-1 mt-1">
                  Originally created by {audit.createdBy} on {format(parseISO(audit.createdAt), 'dd MMM yyyy')}
                </p>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground bg-muted/50 px-3 py-2 rounded-lg">
      <div className="flex items-center gap-1">
        <User className="h-3 w-3" />
        <span>{displayInfo.user}</span>
      </div>
      <div className="flex items-center gap-1">
        <Clock className="h-3 w-3" />
        <span>{format(parseISO(displayInfo.date), 'dd MMM yyyy, hh:mm a')}</span>
      </div>
      {audit.updatedBy && (
        <span className="text-muted-foreground/60">
          (Originally by {audit.createdBy})
        </span>
      )}
    </div>
  );
};