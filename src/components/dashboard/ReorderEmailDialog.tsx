import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink, Loader2, Mail, Send } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import {
  ReorderEmailContent,
  copyReorderEmail,
  openMailtoClient,
  sendReorderEmail,
} from '@/lib/reorderEmail';

interface ReorderEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientName: string;
  initialContent: ReorderEmailContent;
  onSent?: () => void;
}

export function ReorderEmailDialog({
  open,
  onOpenChange,
  clientName,
  initialContent,
  onSent,
}: ReorderEmailDialogProps) {
  const [to, setTo] = useState(initialContent.to);
  const [subject, setSubject] = useState(initialContent.subject);
  const [body, setBody] = useState(initialContent.body);
  const [isSending, setIsSending] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      setTo(initialContent.to);
      setSubject(initialContent.subject);
      setBody(initialContent.body);
    }
  }, [open, initialContent]);

  const payload: ReorderEmailContent = { to, subject, body };

  const handleCopy = async () => {
    try {
      await copyReorderEmail(payload);
      toast({ title: 'Copied', description: 'Email content copied to clipboard.' });
    } catch {
      toast({
        title: 'Could not copy',
        description: 'Please copy the email text manually.',
        variant: 'destructive',
      });
    }
  };

  const handleOpenMailApp = () => {
    openMailtoClient(payload);
    toast({
      title: 'Opening email app',
      description: to.trim()
        ? `Draft prepared for ${clientName}.`
        : 'Add a recipient in your email app if prompted.',
    });
    onSent?.();
    onOpenChange(false);
  };

  const handleSend = async () => {
    if (!to.trim() || !to.includes('@')) {
      toast({
        title: 'Recipient required',
        description: 'Enter a valid client email address to send.',
        variant: 'destructive',
      });
      return;
    }

    setIsSending(true);
    try {
      const result = await sendReorderEmail({ ...payload, clientName });
      toast({
        title: 'Email sent',
        description: `Reorder reminder sent to ${to.trim()} for ${clientName}.`,
      });
      await queryClient.invalidateQueries({ queryKey: ['clientHistories'] });
      onSent?.();
      onOpenChange(false);
      void result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not send email.';
      const isNotConfigured = message.toLowerCase().includes('not configured');

      toast({
        title: isNotConfigured ? 'Server email not configured' : 'Send failed',
        description: isNotConfigured
          ? 'Use "Open in Email App" or "Copy" below, or configure RESEND/SMTP on the send-reorder-email function.'
          : message,
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Send reorder email
          </DialogTitle>
          <DialogDescription>
            Send a restocking reminder to <span className="font-medium text-foreground">{clientName}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 min-w-0">
          <div className="space-y-2">
            <Label htmlFor="reorder-email-to">To *</Label>
            <Input
              id="reorder-email-to"
              type="email"
              placeholder="client@company.com"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reorder-email-subject">Subject</Label>
            <Input
              id="reorder-email-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reorder-email-body">Message</Label>
            <Textarea
              id="reorder-email-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              className="resize-y min-h-[180px]"
            />
          </div>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button type="button" className="w-full gap-2" onClick={handleSend} disabled={isSending}>
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send Email
          </Button>
          <div className="flex w-full gap-2">
            <Button type="button" variant="outline" className="flex-1 gap-2" onClick={handleOpenMailApp}>
              <ExternalLink className="h-4 w-4" />
              Open in Email App
            </Button>
            <Button type="button" variant="outline" className="flex-1 gap-2" onClick={handleCopy}>
              <Copy className="h-4 w-4" />
              Copy
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
