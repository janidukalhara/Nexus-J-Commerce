import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { promotionsTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/promotions", async (req, res) => {
  try {
    const now = new Date();
    const promos = await db.select().from(promotionsTable)
      .where(and(
        eq(promotionsTable.isActive, true),
        sql`(${promotionsTable.expiresAt} IS NULL OR ${promotionsTable.expiresAt} > ${now})`
      ));
    res.json(promos.map(p => ({
      ...p,
      discountValue: parseFloat(p.discountValue as any),
      minOrderValue: p.minOrderValue ? parseFloat(p.minOrderValue as any) : null,
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch promotions");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/promotions", async (req, res) => {
  try {
    const { code, title, description, discountType, discountValue, minOrderValue, maxUses, isActive, expiresAt } = req.body;
    const [promo] = await db.insert(promotionsTable).values({
      code: code.toUpperCase(),
      title,
      description: description ?? null,
      discountType,
      discountValue: discountValue.toString(),
      minOrderValue: minOrderValue?.toString() ?? null,
      maxUses: maxUses ?? null,
      isActive,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    }).returning();

    res.status(201).json({
      ...promo,
      discountValue: parseFloat(promo.discountValue as any),
      minOrderValue: promo.minOrderValue ? parseFloat(promo.minOrderValue as any) : null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create promotion");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/promotions/validate", async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    if (!code || subtotal === undefined) return res.status(400).json({ message: "code and subtotal required" });

    const now = new Date();
    const [promo] = await db.select().from(promotionsTable)
      .where(and(
        eq(promotionsTable.code, code.toUpperCase()),
        eq(promotionsTable.isActive, true),
        sql`(${promotionsTable.expiresAt} IS NULL OR ${promotionsTable.expiresAt} > ${now})`
      )).limit(1);

    if (!promo) return res.status(400).json({ message: "Invalid or expired promo code" });

    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
      return res.status(400).json({ message: "Promo code has reached maximum uses" });
    }

    const minOrderValue = promo.minOrderValue ? parseFloat(promo.minOrderValue as any) : 0;
    if (subtotal < minOrderValue) {
      return res.status(400).json({ message: `Minimum order value of ${minOrderValue} required for this code` });
    }

    const discountValue = parseFloat(promo.discountValue as any);
    const discountAmount = promo.discountType === "percentage"
      ? Math.min(subtotal * (discountValue / 100), subtotal)
      : Math.min(discountValue, subtotal);

    res.json({
      valid: true,
      code: promo.code,
      discountType: promo.discountType,
      discountValue,
      discountAmount,
      message: `${promo.title} — saving ${promo.discountType === "percentage" ? discountValue + "%" : "$" + discountAmount.toFixed(2)}`,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to validate promo");
    res.status(500).json({ message: "Internal server error" });
  }
});

export { router as promotionsRouter };
export default router;
