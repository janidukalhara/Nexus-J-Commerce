import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  productsTable, categoriesTable, productImagesTable, productVariantsTable,
  ordersTable, orderItemsTable, usersTable, supportTicketsTable,
} from "@workspace/db/schema";
import { eq, ilike, desc, sql, inArray, and } from "drizzle-orm";
import { authMiddleware, requireRole } from "../middleware/auth.js";

const router: IRouter = Router();
const adminGuard = [authMiddleware, requireRole("admin")];
const adminOrSupport = [authMiddleware, requireRole("admin", "support")];

// Admin dashboard
router.get("/admin/dashboard", ...adminOrSupport, async (req, res) => {
  try {
    const [revenueResult] = await db.select({
      total: sql<number>`cast(sum(${ordersTable.total}) as float)`,
      count: sql<number>`cast(count(*) as int)`,
    }).from(ordersTable).where(sql`${ordersTable.status} != 'cancelled'`);

    const [{ totalUsers }] = await db.select({ totalUsers: sql<number>`cast(count(*) as int)` }).from(usersTable);
    const [{ totalProducts }] = await db.select({ totalProducts: sql<number>`cast(count(*) as int)` }).from(productsTable);
    const [{ openTickets }] = await db.select({ openTickets: sql<number>`cast(count(*) as int)` }).from(supportTicketsTable).where(eq(supportTicketsTable.status, "open"));

    const recentOrders = await db.select().from(ordersTable)
      .orderBy(desc(ordersTable.createdAt)).limit(10);

    const orderIds = recentOrders.map(o => o.id);
    let orderItemsMap: Record<number, any[]> = {};
    if (orderIds.length > 0) {
      const items = await db.select().from(orderItemsTable).where(inArray(orderItemsTable.orderId, orderIds));
      for (const item of items) {
        if (!orderItemsMap[item.orderId]) orderItemsMap[item.orderId] = [];
        orderItemsMap[item.orderId].push({ ...item, price: parseFloat(item.price as any) });
      }
    }

    const enrichedOrders = recentOrders.map(o => ({
      ...o,
      subtotal: parseFloat(o.subtotal as any),
      shipping: parseFloat(o.shipping as any),
      total: parseFloat(o.total as any),
      discount: parseFloat((o.discount ?? "0") as any),
      items: orderItemsMap[o.id] ?? [],
    }));

    // Revenue by day (last 30 days)
    const revenueByDay = await db.execute(sql`
      SELECT 
        DATE(created_at) as date,
        CAST(SUM(total) AS FLOAT) as revenue,
        CAST(COUNT(*) AS INT) as orders
      FROM orders
      WHERE created_at >= NOW() - INTERVAL '30 days'
        AND status != 'cancelled'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);

    // Top products
    const topProducts = await db.execute(sql`
      SELECT 
        oi.product_id as "productId",
        oi.product_name as "productName",
        CAST(SUM(oi.quantity) AS INT) as "totalSold",
        CAST(SUM(oi.price * oi.quantity) AS FLOAT) as revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.status != 'cancelled'
      GROUP BY oi.product_id, oi.product_name
      ORDER BY "totalSold" DESC
      LIMIT 10
    `);

    // Orders by status
    const ordersByStatus = await db.execute(sql`
      SELECT status, CAST(COUNT(*) AS INT) as count
      FROM orders
      GROUP BY status
    `);

    res.json({
      totalRevenue: revenueResult?.total ?? 0,
      totalOrders: revenueResult?.count ?? 0,
      totalUsers,
      totalProducts,
      recentOrders: enrichedOrders,
      revenueByDay: (revenueByDay as any).rows ?? [],
      topProducts: (topProducts as any).rows ?? [],
      ordersByStatus: (ordersByStatus as any).rows ?? [],
      openTickets,
    });
  } catch (err) {
    req.log.error({ err }, "Admin dashboard failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

// Admin products CRUD
router.get("/admin/products", ...adminOrSupport, async (req, res) => {
  try {
    const { page = "1", limit = "20", search } = req.query as Record<string, string>;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const offset = (pageNum - 1) * limitNum;

    const conditions = search ? [ilike(productsTable.name, `%${search}%`)] : [];
    const whereClause = conditions.length > 0 ? conditions[0] : undefined;

    const [{ total }] = await db.select({ total: sql<number>`cast(count(*) as int)` })
      .from(productsTable).where(whereClause);

    const products = await db.select({
      id: productsTable.id, name: productsTable.name, slug: productsTable.slug,
      price: productsTable.price, salePrice: productsTable.salePrice,
      categoryId: productsTable.categoryId, categoryName: categoriesTable.name,
      gender: productsTable.gender, brand: productsTable.brand,
      isFeatured: productsTable.isFeatured, isNewArrival: productsTable.isNewArrival,
      tags: productsTable.tags,
    }).from(productsTable)
      .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
      .where(whereClause)
      .orderBy(desc(productsTable.createdAt))
      .limit(limitNum).offset(offset);

    const pIds = products.map(p => p.id);
    let imgMap: Record<number, string | null> = {};
    if (pIds.length > 0) {
      const imgs = await db.select({ productId: productImagesTable.productId, url: productImagesTable.url })
        .from(productImagesTable)
        .where(and(inArray(productImagesTable.productId, pIds), eq(productImagesTable.isPrimary, true)));
      for (const img of imgs) imgMap[img.productId] = img.url;
    }

    res.json({
      products: products.map(p => ({
        ...p,
        price: parseFloat(p.price as any),
        salePrice: p.salePrice ? parseFloat(p.salePrice as any) : null,
        primaryImage: imgMap[p.id] ?? null,
        rating: null, reviewCount: 0,
      })),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error({ err }, "Admin list products failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/admin/products", ...adminGuard, async (req, res) => {
  try {
    const { name, slug, description, price, salePrice, categoryId, gender, brand, material, isFeatured, isNewArrival, primaryImageUrl, tags } = req.body;

    const [product] = await db.insert(productsTable).values({
      name, slug, description, price: price.toString(),
      salePrice: salePrice?.toString() ?? null,
      categoryId, gender: gender ?? null, brand: brand ?? null,
      material: material ?? null, isFeatured, isNewArrival,
      careInstructions: null,
      tags: tags ?? [],
    }).returning();

    if (primaryImageUrl) {
      await db.insert(productImagesTable).values({
        productId: product.id, url: primaryImageUrl, altText: name, isPrimary: true, sortOrder: 0,
      });
    }

    const [category] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, categoryId));

    res.status(201).json({
      ...product,
      price: parseFloat(product.price as any),
      salePrice: product.salePrice ? parseFloat(product.salePrice as any) : null,
      categoryName: category?.name ?? "",
      primaryImage: primaryImageUrl ?? null,
      rating: null, reviewCount: 0,
    });
  } catch (err) {
    req.log.error({ err }, "Admin create product failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/admin/products/:id", ...adminGuard, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, slug, description, price, salePrice, categoryId, gender, brand, material, isFeatured, isNewArrival, primaryImageUrl, tags } = req.body;

    const [product] = await db.update(productsTable).set({
      name, slug, description,
      price: price.toString(),
      salePrice: salePrice?.toString() ?? null,
      categoryId, gender: gender ?? null, brand: brand ?? null,
      material: material ?? null, isFeatured, isNewArrival,
      tags: tags ?? [],
      updatedAt: new Date(),
    }).where(eq(productsTable.id, id)).returning();

    if (!product) return res.status(404).json({ message: "Product not found" });

    if (primaryImageUrl) {
      await db.update(productImagesTable).set({ url: primaryImageUrl }).where(and(eq(productImagesTable.productId, id), eq(productImagesTable.isPrimary, true)));
    }

    const [category] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, product.categoryId));

    res.json({
      ...product,
      price: parseFloat(product.price as any),
      salePrice: product.salePrice ? parseFloat(product.salePrice as any) : null,
      categoryName: category?.name ?? "",
      primaryImage: primaryImageUrl ?? null,
      rating: null, reviewCount: 0,
    });
  } catch (err) {
    req.log.error({ err }, "Admin update product failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/admin/products/:id", ...adminGuard, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(productVariantsTable).where(eq(productVariantsTable.productId, id));
    await db.delete(productImagesTable).where(eq(productImagesTable.productId, id));
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Admin delete product failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

// Admin orders
router.get("/admin/orders", ...adminOrSupport, async (req, res) => {
  try {
    const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const offset = (pageNum - 1) * limitNum;

    const whereClause = status ? eq(ordersTable.status, status) : undefined;

    const orders = await db.select().from(ordersTable)
      .where(whereClause)
      .orderBy(desc(ordersTable.createdAt))
      .limit(limitNum).offset(offset);

    const orderIds = orders.map(o => o.id);
    let orderItemsMap: Record<number, any[]> = {};
    if (orderIds.length > 0) {
      const items = await db.select().from(orderItemsTable).where(inArray(orderItemsTable.orderId, orderIds));
      for (const item of items) {
        if (!orderItemsMap[item.orderId]) orderItemsMap[item.orderId] = [];
        orderItemsMap[item.orderId].push({ ...item, price: parseFloat(item.price as any) });
      }
    }

    res.json(orders.map(o => ({
      ...o,
      subtotal: parseFloat(o.subtotal as any),
      shipping: parseFloat(o.shipping as any),
      total: parseFloat(o.total as any),
      discount: parseFloat((o.discount ?? "0") as any),
      items: orderItemsMap[o.id] ?? [],
    })));
  } catch (err) {
    req.log.error({ err }, "Admin list orders failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/admin/orders/:id/status", ...adminOrSupport, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, trackingNumber } = req.body;

    const updates: any = { status, updatedAt: new Date() };
    if (trackingNumber !== undefined) updates.trackingNumber = trackingNumber;

    const [order] = await db.update(ordersTable).set(updates).where(eq(ordersTable.id, id)).returning();
    if (!order) return res.status(404).json({ message: "Order not found" });

    const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
    res.json({
      ...order,
      subtotal: parseFloat(order.subtotal as any),
      shipping: parseFloat(order.shipping as any),
      total: parseFloat(order.total as any),
      discount: parseFloat((order.discount ?? "0") as any),
      items: items.map(i => ({ ...i, price: parseFloat(i.price as any) })),
    });
  } catch (err) {
    req.log.error({ err }, "Admin update order status failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

// Admin users
router.get("/admin/users", ...adminGuard, async (req, res) => {
  try {
    const { page = "1", limit = "20", search } = req.query as Record<string, string>;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const offset = (pageNum - 1) * limitNum;

    const whereClause = search ? ilike(usersTable.email, `%${search}%`) : undefined;

    const [{ total }] = await db.select({ total: sql<number>`cast(count(*) as int)` }).from(usersTable).where(whereClause);
    const users = await db.select({
      id: usersTable.id, email: usersTable.email, firstName: usersTable.firstName,
      lastName: usersTable.lastName, role: usersTable.role, phone: usersTable.phone,
      defaultShippingAddress: usersTable.defaultShippingAddress, createdAt: usersTable.createdAt,
    }).from(usersTable).where(whereClause).orderBy(desc(usersTable.createdAt)).limit(limitNum).offset(offset);

    res.json({ users, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "Admin list users failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/admin/users/:id/role", ...adminGuard, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { role } = req.body;
    if (!["customer", "admin", "support"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const [user] = await db.update(usersTable).set({ role, updatedAt: new Date() }).where(eq(usersTable.id, id)).returning({
      id: usersTable.id, email: usersTable.email, firstName: usersTable.firstName,
      lastName: usersTable.lastName, role: usersTable.role, phone: usersTable.phone,
      defaultShippingAddress: usersTable.defaultShippingAddress, createdAt: usersTable.createdAt,
    });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    req.log.error({ err }, "Admin update user role failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

// Sales report
router.get("/admin/reports/sales", ...adminOrSupport, async (req, res) => {
  try {
    const { period = "30d" } = req.query as Record<string, string>;
    const intervals: Record<string, string> = {
      "7d": "7 days", "30d": "30 days", "90d": "90 days", "1y": "1 year",
    };
    const interval = intervals[period] ?? "30 days";

    const [summary] = await db.execute(sql`
      SELECT 
        CAST(SUM(total) AS FLOAT) as "totalRevenue",
        CAST(COUNT(*) AS INT) as "totalOrders",
        CAST(AVG(total) AS FLOAT) as "averageOrderValue"
      FROM orders
      WHERE created_at >= NOW() - INTERVAL '${sql.raw(interval)}'
        AND status != 'cancelled'
    `) as any;

    const revenueByDay = await db.execute(sql`
      SELECT 
        DATE(created_at) as date,
        CAST(SUM(total) AS FLOAT) as revenue,
        CAST(COUNT(*) AS INT) as orders
      FROM orders
      WHERE created_at >= NOW() - INTERVAL '${sql.raw(interval)}'
        AND status != 'cancelled'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);

    const topCategories = await db.execute(sql`
      SELECT 
        c.name as "categoryName",
        CAST(SUM(oi.price * oi.quantity) AS FLOAT) as revenue,
        CAST(COUNT(DISTINCT o.id) AS INT) as orders
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN products p ON p.id = oi.product_id
      JOIN categories c ON c.id = p.category_id
      WHERE o.created_at >= NOW() - INTERVAL '${sql.raw(interval)}'
        AND o.status != 'cancelled'
      GROUP BY c.name
      ORDER BY revenue DESC
      LIMIT 10
    `);

    const topProducts = await db.execute(sql`
      SELECT 
        oi.product_id as "productId",
        oi.product_name as "productName",
        CAST(SUM(oi.quantity) AS INT) as "totalSold",
        CAST(SUM(oi.price * oi.quantity) AS FLOAT) as revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.created_at >= NOW() - INTERVAL '${sql.raw(interval)}'
        AND o.status != 'cancelled'
      GROUP BY oi.product_id, oi.product_name
      ORDER BY "totalSold" DESC
      LIMIT 10
    `);

    const summaryRow = (summary as any).rows?.[0] ?? {};
    res.json({
      period,
      totalRevenue: summaryRow.totalRevenue ?? 0,
      totalOrders: summaryRow.totalOrders ?? 0,
      averageOrderValue: summaryRow.averageOrderValue ?? 0,
      revenueByDay: (revenueByDay as any).rows ?? [],
      topCategories: (topCategories as any).rows ?? [],
      topProducts: (topProducts as any).rows ?? [],
    });
  } catch (err) {
    req.log.error({ err }, "Sales report failed");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
