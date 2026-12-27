import { serveProductPhoto } from "@/data/product-photos";

export async function GET(_request: Request, { params }: RouteContext<"/media/products/[key]">) {
  const { key } = await params;
  return serveProductPhoto(key);
}
