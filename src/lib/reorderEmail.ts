import { format } from 'date-fns';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { ClientHistory } from '@/types/order';

export type ReorderEmailContent = {
  to: string;
  subject: string;
  body: string;
};

export function buildReorderEmail(
  client: ClientHistory & { predictedDate: Date }
): ReorderEmailContent {
  const lastOrder = client.orders[0];
  const lastOrderDate = lastOrder
    ? format(new Date(lastOrder.orderDate), 'dd MMM yyyy')
    : format(new Date(client.lastOrderDate), 'dd MMM yyyy');
  const lastProduct = lastOrder?.productName || 'our products';
  const lastQuantity = lastOrder?.totalQuantity || client.avgQuantity;

  const subject = `Restocking Support - ${client.clientName}`;
  const body = `Hi ${client.clientName},

Hope you're doing well!

We recently supplied you with ${lastProduct} (${lastQuantity}T) on ${lastOrderDate}. To help you run smoothly and avoid any last-minute disruptions, we'd like to proactively help plan your next order.

Based on your ordering pattern, we anticipate you may need restocking around ${format(client.predictedDate, 'dd MMM yyyy')}. We're here to support you and ensure you don't run out of stock abruptly.

Let us know if you'd like to proceed - we're ready to help!

Best regards,
Your Supply Team`;

  return {
    to: client.contactEmail?.trim() ?? '',
    subject,
    body,
  };
}

export function openMailtoClient({ to, subject, body }: ReorderEmailContent): void {
  const recipient = to.trim() ? encodeURIComponent(to.trim()) : '';
  const href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const link = document.createElement('a');
  link.href = href;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function copyReorderEmail({ to, subject, body }: ReorderEmailContent): Promise<void> {
  const text = `To: ${to || '(add recipient)'}\nSubject: ${subject}\n\n${body}`;
  await navigator.clipboard.writeText(text);
}

export async function sendReorderEmail(
  payload: ReorderEmailContent & { clientName: string }
): Promise<{ delivery: string }> {
  const { data, error } = await supabase.functions.invoke<{ success?: boolean; delivery?: string; error?: string }>(
    'send-reorder-email',
    {
      body: {
        to: payload.to.trim(),
        subject: payload.subject,
        body: payload.body,
        clientName: payload.clientName,
      },
    }
  );

  if (error) {
    if (error instanceof FunctionsHttpError) {
      try {
        const response = await error.context.json();
        throw new Error(response.error ?? error.message);
      } catch {
        throw new Error(error.message);
      }
    }
    throw new Error(error.message);
  }

  if (data?.error) throw new Error(data.error);
  if (!data?.success) throw new Error('Could not send email. Please try again.');

  return { delivery: data.delivery ?? 'sent' };
}
