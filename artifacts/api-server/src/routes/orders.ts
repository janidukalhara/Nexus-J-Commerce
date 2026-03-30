import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderItemsTable,
  cartItemsTable,
  productsTable,
  productImagesTable,
  productVariantsTable,
  promotionsTable,
} from "@workspace/db/schema";
import { eq, and, inArray, sql } from "drizzle-orm";

const router: IRouter = Router();

const SHIPPING_THRESHOLD = 5000;
const SHIPPING_COST = 500;

router.get("/orders", async (req, res) => {
  try {
    const { sessionId } = req.query as { sessionId: string };
    if (!sessionId) return res.status(400).json({ message: "sessionId required" });

    const orders = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.sessionId, sessionId))
      .orderBy(ordersTable.createdAt);

    const orderIds = orders.map((o) => o.id);
    let itemMap: Record<number, typeof orderItemsTable.$inferSelect[]> = {};
    if (orderIds.length > 0) {
      const items = await db
        .select()
        .from(orderItemsTable)
        .where(inArray(orderItemsTable.orderId, orderIds));
      for (const item of items) {
        if (!itemMap[item.orderId]) itemMap[item.orderId] = [];
        itemMap[item.orderId].push(item);
      }
    }

    const result = orders.map((o) => ({
      ...o,
      subtotal: parseFloat(o.subtotal as unknown as string),
      shipping: parseFloat(o.shipping as unknown as string),
      discount: parseFloat((o.discount ?? "0") as unknown as string),
      total: parseFloat(o.total as unknown as string),
      items: (itemMap[o.id] ?? []).map((i) => ({
        ...i,
        price: parseFloat(i.price as unknown as string),
      })),
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch orders");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/orders", async (req, res) => {
  try {
    const { sessionId, userId, shippingAddress, paymentMethod, promoCode } = req.body;
    if (!sessionId || !shippingAddress || !paymentMethod) {
      return res.status(400).json({ message: "sessionId, shippingAddress, and paymentMethod required" });
    }

    const cartItems = await db
      .select({
        id: cartItemsTable.id,
        productId: cartItemsTable.productId,
        variantId: cartItemsTable.variantId,
        quantity: cartItemsTable.quantity,
        productName: productsTable.name,
        price: productsTable.price,
        salePrice: productsTable.salePrice,
      })
      .from(cartItemsTable)
      .leftJoin(productsTable, eq(productsTable.id, cartItemsTable.productId))
      .where(eq(cartItemsTable.sessionId, sessionId));

    if (cartItems.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const productIds = cartItems.map((i) => i.productId);
    let imageMap: Record<number, string | null> = {};
    const images = await db
      .select({ productId: productImagesTable.productId, url: productImagesTable.url })
      .from(productImagesTable)
      .where(and(inArray(productImagesTable.productId, productIds), eq(productImagesTable.isPrimary, true)));
    for (const img of images) {
      imageMap[img.productId] = img.url;
    }

    const variantIds = cartItems.filter((i) => i.variantId).map((i) => i.variantId!);
    let variantMap: Record<number, { size: string | null; color: string | null }> = {};
    if (variantIds.length > 0) {
      const variants = await db
        .select({ id: productVariantsTable.id, size: productVariantsTable.size, color: productVariantsTable.color })
        .from(productVariantsTable)
        .where(inArray(productVariantsTable.id, variantIds));
      for (const v of variants) {
        variantMap[v.id] = { size: v.size, color: v.color };
      }
    }

    const subtotal = cartItems.reduce((sum, item) => {
      const price = item.salePrice
        ? parseFloat(item.salePrice as unknown as string)
        : parseFloat(item.price as unknown as string);
      return sum + price * item.quantity;
    }, 0);

    // Apply promo code discount
    let discount = 0;
    let appliedPromoCode: string | null = null;
    if (promoCode) {
      const now = new Date();
      const [promo] = await db.select().from(promotionsTable)
        .where(and(
          eq(promotionsTable.code, promoCode.toUpperCase()),
          eq(promotionsTable.isActive, true),
          sql`(${promotionsTable.expiresAt} IS NULL OR ${promotionsTable.expiresAt} > ${now})`
        )).limit(1);

      if (promo) {
        const minOrderValue = promo.minOrderValue ? parseFloat(promo.minOrderValue as unknown as string) : 0;
        if (subtotal >= minOrderValue && (promo.maxUses === null || promo.usedCount < promo.maxUses)) {
          const dv = parseFloat(promo.discountValue as unknown as string);
          discount = promo.discountType === "percentage"
            ? Math.min(subtotal * (dv / 100), subtotal)
            : Math.min(dv, subtotal);
          appliedPromoCode = promo.code;
          await db.update(promotionsTable).set({ usedCount: promo.usedCount + 1 }).where(eq(promotionsTable.id, promo.id));
        }
      }
    }

    const shipping = subtotal < SHIPPING_THRESHOLD ? SHIPPING_COST : 0;
    const total = subtotal - discount + shipping;

    const orderNumber = `NXJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const [order] = await db
      .insert(ordersTable)
      .values({
        orderNumber,
        sessionId,
        userId: userId ?? null,
        status: "confirmed",
        shippingAddress,
        paymentMethod,
        promoCode: appliedPromoCode,
        subtotal: subtotal.toFixed(2),
        discount: discount.toFixed(2),
        shipping: shipping.toFixed(2),
        total: total.toFixed(2),
      })
      .returning();

    const orderItemsData = cartItems.map((item) => {
      const price = item.salePrice
        ? parseFloat(item.salePrice as unknown as string)
        : parseFloat(item.price as unknown as string);
      const variant = item.variantId ? variantMap[item.variantId] : null;
      return {
        orderId: order.id,
        productId: item.productId,
        productName: item.productName ?? "",
        productImage: imageMap[item.productId] ?? null,
        quantity: item.quantity,
        price: price.toFixed(2),
        size: variant?.size ?? null,
        color: variant?.color ?? null,
      };
    });

    const insertedItems = await db.insert(orderItemsTable).values(orderItemsData).returning();

    await db.delete(cartItemsTable).where(eq(cartItemsTable.sessionId, sessionId));

    res.status(201).json({
      ...order,
      subtotal,
      discount,
      shipping,
      total,
      items: insertedItems.map((i) => ({
        ...i,
        price: parseFloat(i.price as unknown as string),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create order");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/orders/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid order ID" });

    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!order) return res.status(404).json({ message: "Order not found" });

    const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));

    res.json({
      ...order,
      subtotal: parseFloat(order.subtotal as unknown as string),
      shipping: parseFloat(order.shipping as unknown as string),
      discount: parseFloat((order.discount ?? "0") as unknown as string),
      total: parseFloat(order.total as unknown as string),
      items: items.map((i) => ({
        ...i,
        price: parseFloat(i.price as unknown as string),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch order");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
