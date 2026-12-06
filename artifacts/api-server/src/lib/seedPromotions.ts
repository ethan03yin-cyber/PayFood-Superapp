import { db, promotionsTable } from "@workspace/db";

export async function seedDefaultPromotion(): Promise<void> {
  await db
    .insert(promotionsTable)
    .values({
      title: "A little something on us",
      description: "RM 5 off food orders over RM 25.",
      code: "JOMPAYFOOD",
      discountAmountCents: 500,
      minimumOrderCents: 2500,
      placement: "both",
      isActive: true,
      createdBy: "system",
    })
    .onConflictDoNothing({ target: promotionsTable.code });
}
