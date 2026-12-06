import { z } from 'zod';

export const LoginResponse = z.object({
  access_token: z.string().min(20),
  token_type: z.string(),
  expires_in: z.number().positive(),
});

export const UserResponse = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.email(),
});

export const MessageResponse = z.object({
  id: z.string(),
  subject: z.string(),
  message: z.string(),
  user_id: z.string().nullable(),
});

export const InvoiceResponse = z.object({
  id: z.string(),
  invoice_number: z.string().regex(/^INV-\d+$/),
  user_id: z.string(),
  total: z.number().nonnegative(),
});

export const InvoiceWithStatus = InvoiceResponse.extend({
  subtotal: z.number().nonnegative(),
  eco_discount_percentage: z.number().nullable(),
  eco_discount_amount: z.number().nonnegative(),
  additional_discount_amount: z.number().nonnegative(),
  status: z.enum(['AWAITING_FULFILLMENT', 'ON_HOLD', 'AWAITING_SHIPMENT', 'SHIPPED', 'COMPLETED']),
  invoicelines: z.array(
    z.object({
      product_id: z.string(),
      quantity: z.number().int().positive(),
      unit_price: z.number().nonnegative(),
    }),
  ),
});

/** The list endpoint returns a lighter invoice (no discount breakdown, no lines). */
export const InvoiceList = z.object({
  data: z.array(
    InvoiceResponse.extend({
      status: InvoiceWithStatus.shape.status,
    }),
  ),
});

export const Product = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number().positive(),
});

export type Message = z.infer<typeof MessageResponse>;
export type Invoice = z.infer<typeof InvoiceResponse>;
