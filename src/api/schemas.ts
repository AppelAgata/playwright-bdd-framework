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

export type Message = z.infer<typeof MessageResponse>;
export type Invoice = z.infer<typeof InvoiceResponse>;
