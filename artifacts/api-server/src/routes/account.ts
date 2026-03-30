import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import {
  usersTable,
  ordersTable,
  orderItemsTable,
  wishlistItemsTable,
  productsTable,
  productImagesTable,
  promotionsTable,
  productViewsTable,
  categoriesTable,
} from "@workspace/db/schema";
import { eq, and, inArray, sql, desc, gte } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";

const router: IRouter = Router();

function sanitizeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash, ...rest } = user;
  return rest;
}

router.get("/account/profile", authMiddleware, async (req, res) => {
  try {
    const authUser = (req as any).user;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authUser.id)).limit(1);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(sanitizeUser(user));
  } catch (err) {
    req.log.error({ err }, "Get profile failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/account/profile", authMiddleware, async (req, res) => {
  try {
    const authUser = (req as any).user;
    const { firstName, lastName, phone, defaultShippingAddress } = req.body;

    const [updated] = await db.update(usersTable)
      .set({ firstName, lastName, phone, defaultShippingAddress, updatedAt: new Date() })
      .where(eq(usersTable.id, authUser.id))
      .returning();

    res.json(sanitizeUser(updated));
  } catch (err) {
    req.log.error({ err }, "Update profile failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/account/change-password", authMiddleware, async (req, res) => {
  try {
    const authUser = (req as any).user;
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ message: "Both passwords required" });
    if (newPassword.length < 8) return res.status(400).json({ message: "New password must be at least 8 characters" });

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authUser.id)).limit(1);
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) return res.status(400).json({ message: "Current password is incorrect" });

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.update(usersTable).set({ passwordHash, updatedAt: new Date() }).where(eq(usersTable.id, authUser.id));
    res.json({ message: "Password changed successfully" });
  } catch (err) {
    req.log.error({ err }, "Change password failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/account/dashboard", authMiddleware, async (req, res) => {
  try {
    const authUser = (req as any).user;
    const user = await db.select().from(usersTable).where(eq(usersTable.id, authUser.id)).limit(1);
    if (!user[0]) return res.status(404).json({ message: "User not found" });

    // Recent orders (by user ID or session matching)
    const orders = await db.select().from(ordersTable)
      .where(eq(ordersTable.userId, authUser.id))
      .orderBy(desc(ordersTable.createdAt))
      .limit(5);

    const orderIds = orders.map(o => o.id);
    let orderItemsMap: Record<number, any[]> = {};
    if (orderIds.length > 0) {
      const items = await db.select().from(orderItemsTable).where(inArray(orderItemsTable.orderId, orderIds));
      for (const item of items) {
        if (!orderItemsMap[item.orderId]) orderItemsMap[item.orderId] = [];
        orderItemsMap[item.orderId].push({ ...item, price: parseFloat(item.price as any) });
      }
    }

    const enrichedOrders = orders.map(o => ({
      ...o,
      subtotal: parseFloat(o.subtotal as any),
      shipping: parseFloat(o.shipping as any),
      total: parseFloat(o.total as any),
      discount: parseFloat((o as any).discount as any ?? "0"),
      items: orderItemsMap[o.id] ?? [],
    }));

    // Order stats
    const allOrders = await db.select({ total: sql<number>`cast(sum(${ordersTable.total}) as float)`, count: sql<number>`cast(count(*) as int)` })
      .from(ordersTable).where(eq(ordersTable.userId, authUser.id));

    // Wishlist
    const wishlistRaw = await db.select({
      id: wishlistItemsTable.id,
      productId: wishlistItemsTable.productId,
      sessionId: wishlistItemsTable.sessionId,
      productName: productsTable.name,
      price: productsTable.price,
      salePrice: productsTable.salePrice,
    }).from(wishlistItemsTable)
      .leftJoin(productsTable, eq(productsTable.id, wishlistItemsTable.productId))
      .where(eq(wishlistItemsTable.sessionId, `user-${authUser.id}`))
      .limit(10);

    const wishlistProductIds = wishlistRaw.map(w => w.productId);
    let wishlistImageMap: Record<number, string | null> = {};
    if (wishlistProductIds.length > 0) {
      const imgs = await db.select({ productId: productImagesTable.productId, url: productImagesTable.url })
        .from(productImagesTable)
        .where(and(inArray(productImagesTable.productId, wishlistProductIds), eq(productImagesTable.isPrimary, true)));
      for (const img of imgs) wishlistImageMap[img.productId] = img.url;
    }

    const wishlistItems = wishlistRaw.map(w => ({
      id: w.id,
      productId: w.productId,
      productName: w.productName ?? "",
      productImage: wishlistImageMap[w.productId] ?? null,
      price: parseFloat(w.price as any),
      salePrice: w.salePrice ? parseFloat(w.salePrice as any) : null,
      sessionId: w.sessionId,
    }));

    // Recommendations based on viewed categories
    const recentViews = await db.select({ categoryId: productViewsTable.categoryId })
      .from(productViewsTable)
      .where(eq(productViewsTable.userId, authUser.id))
      .orderBy(desc(productViewsTable.viewedAt))
      .limit(20);

    const categoryCounts: Record<number, number> = {};
    for (const v of recentViews) {
      categoryCounts[v.categoryId] = (categoryCounts[v.categoryId] ?? 0) + 1;
    }
    const topCategoryIds = Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id]) => parseInt(id));

    let recommendations: any[] = [];
    if (topCategoryIds.length > 0) {
      recommendations = await db.select({
        id: productsTable.id, name: productsTable.name, slug: productsTable.slug,
        price: productsTable.price, salePrice: productsTable.salePrice,
        categoryId: productsTable.categoryId, categoryName: categoriesTable.name,
        gender: productsTable.gender, brand: productsTable.brand,
        isFeatured: productsTable.isFeatured, isNewArrival: productsTable.isNewArrival,
        tags: productsTable.tags,
      }).from(productsTable)
        .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
        .where(inArray(productsTable.categoryId, topCategoryIds))
        .limit(8);

      const recIds = recommendations.map(r => r.id);
      let recImgMap: Record<number, string | null> = {};
      if (recIds.length > 0) {
        const imgs = await db.select({ productId: productImagesTable.productId, url: productImagesTable.url })
          .from(productImagesTable)
          .where(and(inArray(productImagesTable.productId, recIds), eq(productImagesTable.isPrimary, true)));
        for (const img of imgs) recImgMap[img.productId] = img.url;
      }
      recommendations = recommendations.map(r => ({
        ...r,
        price: parseFloat(r.price as any),
        salePrice: r.salePrice ? parseFloat(r.salePrice as any) : null,
        primaryImage: recImgMap[r.id] ?? null,
        rating: null, reviewCount: 0,
      }));
    }

    // If no recommendations, show featured
    if (recommendations.length === 0) {
      const featured = await db.select({
        id: productsTable.id, name: productsTable.name, slug: productsTable.slug,
        price: productsTable.price, salePrice: productsTable.salePrice,
        categoryId: productsTable.categoryId, categoryName: categoriesTable.name,
        gender: productsTable.gender, brand: productsTable.brand,
        isFeatured: productsTable.isFeatured, isNewArrival: productsTable.isNewArrival,
        tags: productsTable.tags,
      }).from(productsTable)
        .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
        .where(eq(productsTable.isFeatured, true)).limit(8);

      const recIds = featured.map(r => r.id);
      let recImgMap: Record<number, string | null> = {};
      if (recIds.length > 0) {
        const imgs = await db.select({ productId: productImagesTable.productId, url: productImagesTable.url })
          .from(productImagesTable)
          .where(and(inArray(productImagesTable.productId, recIds), eq(productImagesTable.isPrimary, true)));
        for (const img of imgs) recImgMap[img.productId] = img.url;
      }
      recommendations = featured.map(r => ({
        ...r,
        price: parseFloat(r.price as any),
        salePrice: r.salePrice ? parseFloat(r.salePrice as any) : null,
        primaryImage: recImgMap[r.id] ?? null,
        rating: null, reviewCount: 0,
      }));
    }

    // Active promotions
    const now = new Date();
    const activePromotions = await db.select().from(promotionsTable)
      .where(and(
        eq(promotionsTable.isActive, true),
        sql`(${promotionsTable.expiresAt} IS NULL OR ${promotionsTable.expiresAt} > ${now})`
      )).limit(5);

    res.json({
      recentOrders: enrichedOrders,
      wishlistItems,
      recommendations,
      activePromotions: activePromotions.map(p => ({
        ...p,
        discountValue: parseFloat(p.discountValue as any),
        minOrderValue: p.minOrderValue ? parseFloat(p.minOrderValue as any) : null,
      })),
      totalOrders: allOrders[0]?.count ?? 0,
      totalSpent: allOrders[0]?.total ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Get dashboard failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
