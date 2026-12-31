import { z } from "zod";

const text = z.string().trim().min(1).max(90);
const entry = z.tuple([text, z.string().trim().min(1).max(800)]);
const amount = z.number().int().min(0).max(100_000_000);

export const campaignPreviewSchema = z.object({
  published: z.boolean().optional(),
  shipping: amount,
  payment: z.string().trim().max(90),
  bundles: z.array(z.object({
    quantity: z.number().int().min(2).max(99),
    price: amount.min(1),
    shipping: amount,
  })).max(8).refine(packs => new Set(packs.map(pack => pack.quantity)).size === packs.length),
  ingredients: z.array(entry).max(10),
  specifications: z.array(entry).max(10),
  usage: z.array(entry).max(10),
  faq: z.array(entry).max(10),
  sampleFields: z.array(z.tuple([text, text])).max(8),
});

export type CampaignPreview = z.infer<typeof campaignPreviewSchema>;

export function readCampaignPreviewFields(data: FormData) {
  const number = (value: string) => /^\d{1,9}$/.test(value) ? Number(value) : NaN;
  const lines = (field: string) => String(data.get(field) ?? "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const pairs = (field: string) => lines(field).map(line => {
    const separator = line.indexOf("|");
    return separator < 0 ? [line] : [line.slice(0, separator), line.slice(separator + 1)];
  });
  const bundles = lines("previewBundles").map(line => {
    const [quantity, price, shipping, ...extra] = line.split("|").map(value => value.trim());
    return { quantity: number(quantity ?? ""), price: number(price ?? ""), shipping: extra.length ? NaN : number(shipping ?? "") };
  });
  return campaignPreviewSchema.safeParse({
    shipping: number(String(data.get("previewShipping") ?? "0").trim()),
    payment: data.get("previewPayment") ?? "",
    bundles,
    ingredients: pairs("previewIngredients"),
    specifications: pairs("previewSpecifications"),
    usage: pairs("previewUsage"),
    faq: pairs("previewFaq"),
    sampleFields: pairs("previewFields"),
  });
}
