import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  productViewsTable, productsTable, categoriesTable, productImagesTable,
} from "@workspace/db/schema";
import { eq, and, inArray, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

router.post("/products/:id/track-view", async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    const { sessionId, userId } = req.body;
    if (!sessionId) return res.status(400).json({ message: "sessionId required" });

    const [product] = await db.select({ categoryId: productsTable.categoryId })
      .from(productsTable).where(eq(productsTable.id, productId)).limit(1);
    if (!product) return res.status(404).json({ message: "Product not found" });

    await db.insert(productViewsTable).values({
      productId,
      sessionId,
      userId: userId ?? null,
      categoryId: product.categoryId,
    });

    res.json({ message: "View tracked" });
  } catch (err) {
    req.log.error({ err }, "Track view failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/recommendations", async (req, res) => {
  try {
    const { sessionId, userId, limit = "8" } = req.query as Record<string, string>;
    const limitNum = Math.min(20, parseInt(limit));

    if (!sessionId) return res.status(400).json({ message: "sessionId required" });

    // Get category preferences from views
    const recentViews = await db.select({ categoryId: productViewsTable.categoryId })
      .from(productViewsTable)
      .where(sessionId ? eq(productViewsTable.sessionId, sessionId) : sql`false`)
      .orderBy(desc(productViewsTable.viewedAt))
      .limit(30);

    let productList: any[] = [];

    if (recentViews.length > 0) {
      const categoryCounts: Record<number, number> = {};
      for (const v of recentViews) {
        categoryCounts[v.categoryId] = (categoryCounts[v.categoryId] ?? 0) + 1;
      }
      const topCategoryIds = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id]) => parseInt(id));

      productList = await db.select({
        id: productsTable.id, name: productsTable.name, slug: productsTable.slug,
        price: productsTable.price, salePrice: productsTable.salePrice,
        categoryId: productsTable.categoryId, categoryName: categoriesTable.name,
        gender: productsTable.gender, brand: productsTable.brand,
        isFeatured: productsTable.isFeatured, isNewArrival: productsTable.isNewArrival,
        tags: productsTable.tags,
      }).from(productsTable)
        .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
        .where(inArray(productsTable.categoryId, topCategoryIds))
        .limit(limitNum);
    }

    // Fallback to featured products
    if (productList.length < limitNum) {
      const featured = await db.select({
        id: productsTable.id, name: productsTable.name, slug: productsTable.slug,
        price: productsTable.price, salePrice: productsTable.salePrice,
        categoryId: productsTable.categoryId, categoryName: categoriesTable.name,
        gender: productsTable.gender, brand: productsTable.brand,
        isFeatured: productsTable.isFeatured, isNewArrival: productsTable.isNewArrival,
        tags: productsTable.tags,
      }).from(productsTable)
        .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
        .where(eq(productsTable.isFeatured, true))
        .limit(limitNum - productList.length);
      productList = [...productList, ...featured];
    }

    const pIds = productList.map(p => p.id);
    let imgMap: Record<number, string | null> = {};
    if (pIds.length > 0) {
      const imgs = await db.select({ productId: productImagesTable.productId, url: productImagesTable.url })
        .from(productImagesTable)
        .where(and(inArray(productImagesTable.productId, pIds), eq(productImagesTable.isPrimary, true)));
      for (const img of imgs) imgMap[img.productId] = img.url;
    }

    res.json(productList.map(p => ({
      ...p,
      price: parseFloat(p.price as any),
      salePrice: p.salePrice ? parseFloat(p.salePrice as any) : null,
      primaryImage: imgMap[p.id] ?? null,
      rating: null, reviewCount: 0,
    })));
  } catch (err) {
    req.log.error({ err }, "Recommendations failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
