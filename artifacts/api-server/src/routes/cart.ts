import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { cartItemsTable, productsTable, productImagesTable, productVariantsTable } from "@workspace/db/schema";
import { eq, and, inArray } from "drizzle-orm";

const router: IRouter = Router();

const SHIPPING_THRESHOLD = 5000;
const SHIPPING_COST = 500;

async function buildCart(sessionId: string) {
  const items = await db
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

  const productIds = items.map((i) => i.productId);
  let imageMap: Record<number, string | null> = {};
  if (productIds.length > 0) {
    const images = await db
      .select({ productId: productImagesTable.productId, url: productImagesTable.url })
      .from(productImagesTable)
      .where(and(inArray(productImagesTable.productId, productIds), eq(productImagesTable.isPrimary, true)));
    for (const img of images) {
      imageMap[img.productId] = img.url;
    }
  }

  let variantMap: Record<number, { size: string | null; color: string | null }> = {};
  const variantIds = items.filter((i) => i.variantId).map((i) => i.variantId!);
  if (variantIds.length > 0) {
    const variants = await db
      .select({ id: productVariantsTable.id, size: productVariantsTable.size, color: productVariantsTable.color })
      .from(productVariantsTable)
      .where(inArray(productVariantsTable.id, variantIds));
    for (const v of variants) {
      variantMap[v.id] = { size: v.size, color: v.color };
    }
  }

  const cartItems = items.map((item) => {
    const price = item.salePrice
      ? parseFloat(item.salePrice as unknown as string)
      : parseFloat(item.price as unknown as string);
    const variant = item.variantId ? variantMap[item.variantId] : null;
    return {
      id: item.id,
      productId: item.productId,
      productName: item.productName ?? "",
      productImage: imageMap[item.productId] ?? null,
      variantId: item.variantId ?? null,
      size: variant?.size ?? null,
      color: variant?.color ?? null,
      price,
      quantity: item.quantity,
      subtotal: price * item.quantity,
    };
  });

  const subtotal = cartItems.reduce((sum, i) => sum + i.subtotal, 0);
  const shipping = subtotal > 0 && subtotal < SHIPPING_THRESHOLD ? SHIPPING_COST : 0;
  const total = subtotal + shipping;

  return {
    items: cartItems,
    itemCount: cartItems.reduce((sum, i) => sum + i.quantity, 0),
    subtotal,
    shipping,
    total,
  };
}

router.get("/cart", async (req, res) => {
  try {
    const { sessionId } = req.query as { sessionId: string };
    if (!sessionId) return res.status(400).json({ message: "sessionId required" });
    const cart = await buildCart(sessionId);
    res.json(cart);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch cart");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/cart", async (req, res) => {
  try {
    const { sessionId, productId, variantId, quantity } = req.body;
    if (!sessionId || !productId || !quantity) {
      return res.status(400).json({ message: "sessionId, productId, and quantity required" });
    }

    const existing = await db
      .select()
      .from(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.sessionId, sessionId),
          eq(cartItemsTable.productId, productId),
          variantId ? eq(cartItemsTable.variantId, variantId) : eq(cartItemsTable.variantId, variantId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(cartItemsTable)
        .set({ quantity: existing[0].quantity + quantity, updatedAt: new Date() })
        .where(eq(cartItemsTable.id, existing[0].id));
    } else {
      await db.insert(cartItemsTable).values({
        sessionId,
        productId,
        variantId: variantId ?? null,
        quantity,
      });
    }

    const cart = await buildCart(sessionId);
    res.json(cart);
  } catch (err) {
    req.log.error({ err }, "Failed to add to cart");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/cart/:itemId", async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    const { quantity } = req.body;
    if (!quantity || quantity < 1) return res.status(400).json({ message: "Valid quantity required" });

    const [updated] = await db
      .update(cartItemsTable)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItemsTable.id, itemId))
      .returning();

    if (!updated) return res.status(404).json({ message: "Cart item not found" });

    const product = await db
      .select({ name: productsTable.name, price: productsTable.price, salePrice: productsTable.salePrice })
      .from(productsTable)
      .where(eq(productsTable.id, updated.productId))
      .limit(1);

    const p = product[0];
    const price = p?.salePrice
      ? parseFloat(p.salePrice as unknown as string)
      : parseFloat((p?.price ?? "0") as unknown as string);

    res.json({
      id: updated.id,
      productId: updated.productId,
      productName: p?.name ?? "",
      productImage: null,
      variantId: updated.variantId,
      size: null,
      color: null,
      price,
      quantity: updated.quantity,
      subtotal: price * updated.quantity,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update cart item");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/cart/:itemId", async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    await db.delete(cartItemsTable).where(eq(cartItemsTable.id, itemId));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to remove cart item");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
