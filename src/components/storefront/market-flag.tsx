import Image from "next/image";
import { marketFlagSource } from "@/domain/markets";

export function MarketFlag({ code }: { code: string }) {
  return <Image className="market-flag" src={marketFlagSource(code)} alt="" width={17} height={12} />;
}
