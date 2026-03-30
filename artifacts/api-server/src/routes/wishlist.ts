import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { wishlistItemsTable, productsTable, productImagesTable } from "@workspace/db/schema";
import { eq, and, inArray } from "drizzle-orm";

const router: IRouter = Router();

router.get("/wishlist", async (req, res) => {
  try {
    const { sessionId } = req.query as { sessionId: string };
    if (!sessionId) return res.status(400).json({ message: "sessionId required" });

    const items = await db
      .select({
        id: wishlistItemsTable.id,
        productId: wishlistItemsTable.productId,
        sessionId: wishlistItemsTable.sessionId,
        productName: productsTable.name,
        price: productsTable.price,
        salePrice: productsTable.salePrice,
      })
      .from(wishlistItemsTable)
      .leftJoin(productsTable, eq(productsTable.id, wishlistItemsTable.productId))
      .where(eq(wishlistItemsTable.sessionId, sessionId));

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

    const result = items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName ?? "",
      productImage: imageMap[item.productId] ?? null,
      price: parseFloat(item.price as unknown as string),
      salePrice: item.salePrice ? parseFloat(item.salePrice as unknown as string) : null,
      sessionId: item.sessionId,
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch wishlist");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/wishlist", async (req, res) => {
  try {
    const { sessionId, productId } = req.body;
    if (!sessionId || !productId) return res.status(400).json({ message: "sessionId and productId required" });

    const existing = await db
      .select()
      .from(wishlistItemsTable)
      .where(and(eq(wishlistItemsTable.sessionId, sessionId), eq(wishlistItemsTable.productId, productId)))
      .limit(1);

    if (existing.length > 0) {
      const product = await db
        .select({ name: productsTable.name, price: productsTable.price, salePrice: productsTable.salePrice })
        .from(productsTable)
        .where(eq(productsTable.id, productId))
        .limit(1);
      const p = product[0];
      return res.json({
        id: existing[0].id,
        productId,
        productName: p?.name ?? "",
        productImage: null,
        price: parseFloat((p?.price ?? "0") as unknown as string),
        salePrice: p?.salePrice ? parseFloat(p.salePrice as unknown as string) : null,
        sessionId,
      });
    }

    const [item] = await db
      .insert(wishlistItemsTable)
      .values({ sessionId, productId })
      .returning();

    const product = await db
      .select({ name: productsTable.name, price: productsTable.price, salePrice: productsTable.salePrice })
      .from(productsTable)
      .where(eq(productsTable.id, productId))
      .limit(1);
    const p = product[0];

    res.json({
      id: item.id,
      productId: item.productId,
      productName: p?.name ?? "",
      productImage: null,
      price: parseFloat((p?.price ?? "0") as unknown as string),
      salePrice: p?.salePrice ? parseFloat(p.salePrice as unknown as string) : null,
      sessionId: item.sessionId,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to add to wishlist");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/wishlist/:productId", async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    const { sessionId } = req.query as { sessionId: string };
    if (!sessionId) return res.status(400).json({ message: "sessionId required" });

    await db
      .delete(wishlistItemsTable)
      .where(and(eq(wishlistItemsTable.sessionId, sessionId), eq(wishlistItemsTable.productId, productId)));

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to remove from wishlist");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
