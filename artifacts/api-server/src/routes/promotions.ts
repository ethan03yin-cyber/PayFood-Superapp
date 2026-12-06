import { clerkClient, getAuth } from "@clerk/express";
import { db, promotionsTable, type Promotion as StoredPromotion } from "@workspace/db";
import {
  CreateOwnerPromotionBody,
  CreateOwnerPromotionResponse,
  GetOwnerStatusResponse,
  ListOwnerPromotionsResponse,
  ListPromotionsResponse,
  UpdateOwnerPromotionBody,
  UpdateOwnerPromotionParams,
  UpdateOwnerPromotionResponse,
} from "@workspace/api-zod";
import { and, desc, eq, or } from "drizzle-orm";
import { Router, type IRouter } from "express";
import { isOwnerUser, requireOwner } from "../middlewares/requireOwner";

const router: IRouter = Router();

function toPromotion(row: StoredPromotion) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    code: row.code,
    discountAmount: row.discountAmountCents / 100,
    minimumOrder:
      row.minimumOrderCents === null ? null : row.minimumOrderCents / 100,
    placement: row.placement,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

router.get("/promotions", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(promotionsTable)
    .where(
      and(
        eq(promotionsTable.isActive, true),
        or(
          eq(promotionsTable.placement, "code"),
          eq(promotionsTable.placement, "featured"),
          eq(promotionsTable.placement, "both"),
        ),
      ),
    )
    .orderBy(desc(promotionsTable.createdAt));

  res.json(ListPromotionsResponse.parse(rows.map(toPromotion)));
});

router.get("/owner/status", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  const isOwner = await isOwnerUser(userId);
  res.json(GetOwnerStatusResponse.parse({ isOwner }));
});

router.get("/owner/promotions", requireOwner, async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(promotionsTable)
    .orderBy(desc(promotionsTable.createdAt));

  res.json(ListOwnerPromotionsResponse.parse(rows.map(toPromotion)));
});

router.post("/owner/promotions", requireOwner, async (req, res): Promise<void> => {
  const parsed = CreateOwnerPromotionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { title, description, code, discountAmount, minimumOrder, placement } =
    parsed.data;
  const normalizedCode = code?.trim().toUpperCase() || null;
  if (!title.trim() || !description.trim()) {
    res.status(400).json({ error: "Title and description are required." });
    return;
  }
  if (placement !== "featured" && !normalizedCode) {
    res.status(400).json({ error: "A promo code is required for this offer." });
    return;
  }

  try {
    const [row] = await db
      .insert(promotionsTable)
      .values({
        title: title.trim(),
        description: description.trim(),
        code: normalizedCode,
        discountAmountCents: Math.round(discountAmount * 100),
        minimumOrderCents:
          minimumOrder === null ? null : Math.round(minimumOrder * 100),
        placement,
        isActive: true,
        createdBy: getAuth(req).userId ?? "unknown",
      })
      .returning();

    res
      .status(201)
      .json(CreateOwnerPromotionResponse.parse(toPromotion(row)));
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      res.status(409).json({ error: "That promo code is already in use." });
      return;
    }
    throw error;
  }
});

router.patch(
  "/owner/promotions/:id",
  requireOwner,
  async (req, res): Promise<void> => {
    const params = UpdateOwnerPromotionParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const parsed = UpdateOwnerPromotionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    if (Object.keys(parsed.data).length === 0) {
      res.status(400).json({ error: "At least one promotion field is required." });
      return;
    }

    const [current] = await db
      .select()
      .from(promotionsTable)
      .where(eq(promotionsTable.id, params.data.id));

    if (!current) {
      res.status(404).json({ error: "Promotion not found." });
      return;
    }

    const updates = parsed.data;
    const title = updates.title?.trim() ?? current.title;
    const description = updates.description?.trim() ?? current.description;
    const code =
      updates.code === undefined
        ? current.code
        : updates.code?.trim().toUpperCase() || null;
    const placement = updates.placement ?? current.placement;

    if (!title || !description) {
      res.status(400).json({ error: "Title and description are required." });
      return;
    }
    if (placement !== "featured" && !code) {
      res.status(400).json({ error: "A promo code is required for this offer." });
      return;
    }

    try {
      const [row] = await db
        .update(promotionsTable)
        .set({
          title,
          description,
          code,
          discountAmountCents:
            updates.discountAmount === undefined
              ? current.discountAmountCents
              : Math.round(updates.discountAmount * 100),
          minimumOrderCents:
            updates.minimumOrder === undefined
              ? current.minimumOrderCents
              : updates.minimumOrder === null
                ? null
                : Math.round(updates.minimumOrder * 100),
          placement,
          isActive: updates.isActive ?? current.isActive,
        })
        .where(eq(promotionsTable.id, params.data.id))
        .returning();

      if (!row) {
        res.status(404).json({ error: "Promotion not found." });
        return;
      }

      res.json(UpdateOwnerPromotionResponse.parse(toPromotion(row)));
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23505"
      ) {
        res.status(409).json({ error: "That promo code is already in use." });
        return;
      }
      throw error;
    }
  },
);

export default router;
