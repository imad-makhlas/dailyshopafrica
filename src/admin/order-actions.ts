"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasAdminSession } from "@/admin/access";
import { usesD1 } from "@/data/d1";
import { closeManualOrder, deleteSimulatedOrder, readAdcomboOrderIds, saveAdcomboStatuses } from "@/data/d1-orders";
import { fetchAdcomboStatuses } from "@/integrations/adcombo";
import { adcomboApiKey } from "@/integrations/checkout-mode";

export async function refreshAdcomboStatuses() {
  if (!usesD1() || !(await hasAdminSession())) return;
  const key = adcomboApiKey();
  if (!key) redirect("/admin?section=orders&adcombo=missing-key");
  const checkedAt = new Date().toISOString();
  let result = "ok";
  try {
    const ids = await readAdcomboOrderIds();
    const allowedIds = new Set(ids);
    const statuses = await fetchAdcomboStatuses(key, ids);
    await saveAdcomboStatuses(statuses.filter(({ id }) => allowedIds.has(id)), checkedAt);
    if (statuses.length === 0) result = "empty";
  } catch {
    result = "error";
  }
  revalidatePath("/admin");
  redirect(`/admin?section=orders&adcombo=${result}`);
}

export async function updateManualOrder(formData: FormData) {
  if (!usesD1() || !(await hasAdminSession())) return;
  const reference = z.uuid().safeParse(formData.get("reference"));
  const status = z.enum(["SUBMITTED", "CANCELLED"]).safeParse(formData.get("status"));
  const externalOrderId = z.string().trim().max(250).safeParse(formData.get("externalOrderId") ?? "");
  if (!reference.success || !status.success || !externalOrderId.success) return;
  await closeManualOrder(reference.data, status.data, status.data === "SUBMITTED" ? externalOrderId.data || undefined : undefined);
  revalidatePath("/admin");
  redirect("/admin?section=orders");
}

export async function removeSimulatedOrder(formData: FormData) {
  if (!usesD1() || !(await hasAdminSession())) return;
  const reference = z.uuid().safeParse(formData.get("reference"));
  if (!reference.success) return;
  await deleteSimulatedOrder(reference.data);
  revalidatePath("/admin");
  redirect("/admin?section=orders");
}
