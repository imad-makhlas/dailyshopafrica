import { z } from "zod";

export const attributionFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type Attribution = Partial<Record<(typeof attributionFields)[number], string>>;

export function readAttribution(read: (key: string) => unknown): Attribution {
  const attribution: Attribution = {};
  for (const key of attributionFields) {
    const value = z.string().trim().min(1).max(120).regex(/^[\p{L}\p{N} _./:+-]+$/u).safeParse(read(key));
    if (value.success) attribution[key] = value.data;
  }
  return attribution;
}

export const maxOrderQuantity = 5;
export const orderQuantitySchema = z.coerce.number().int().min(1).max(maxOrderQuantity);

export const checkoutSchema = z.object({
  reference: z.uuid(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 .-]{6,19}$/).refine((value) => {
    const length = value.replace(/\D/g, "").length;
    return length >= 8 && length <= 15;
  }),
  city: z.string().trim().min(2).max(100),
  quantity: orderQuantitySchema,
});

export type OrderFormState = { message?: string };
