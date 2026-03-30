import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  productImagesTable,
  productVariantsTable,
  categoriesTable,
  reviewsTable,
} from "@workspace/db/schema";
import { eq, and, gte, lte, ilike, sql, inArray, ne } from "drizzle-orm";

const router: IRouter = Router();

router.get("/products", async (req, res) => {
  try {
    const {
      categoryId,
      subcategory,
      gender,
      search,
      minPrice,
      maxPrice,
      sort,
      page = "1",
      limit = "24",
      featured,
      newArrival,
    } = req.query as Record<string, string>;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];

    if (categoryId) {
      conditions.push(eq(productsTable.categoryId, parseInt(categoryId)));
    }
    if (gender) {
      conditions.push(eq(productsTable.gender, gender));
    }
    if (search) {
      conditions.push(ilike(productsTable.name, `%${search}%`));
    }
    if (minPrice) {
      conditions.push(gte(productsTable.price, minPrice));
    }
    if (maxPrice) {
      conditions.push(lte(productsTable.price, maxPrice));
    }
    if (featured === "true") {
      conditions.push(eq(productsTable.isFeatured, true));
    }
    if (newArrival === "true") {
      conditions.push(eq(productsTable.isNewArrival, true));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const totalResult = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(productsTable)
      .where(whereClause);
    const total = totalResult[0]?.count ?? 0;

    let orderBy;
    switch (sort) {
      case "price_asc":
        orderBy = sql`${productsTable.price} asc`;
        break;
      case "price_desc":
        orderBy = sql`${productsTable.price} desc`;
        break;
      case "popular":
        orderBy = sql`${productsTable.isFeatured} desc`;
        break;
      default:
        orderBy = sql`${productsTable.createdAt} desc`;
    }

    const products = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        slug: productsTable.slug,
        price: productsTable.price,
        salePrice: productsTable.salePrice,
        categoryId: productsTable.categoryId,
        categoryName: categoriesTable.name,
        gender: productsTable.gender,
        brand: productsTable.brand,
        isFeatured: productsTable.isFeatured,
        isNewArrival: productsTable.isNewArrival,
        tags: productsTable.tags,
        createdAt: productsTable.createdAt,
      })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
      .where(whereClause)
      .orderBy(orderBy)
      .limit(limitNum)
      .offset(offset);

    const productIds = products.map((p) => p.id);

    let imageMap: Record<number, string | null> = {};
    let ratingMap: Record<number, { rating: number; count: number }> = {};

    if (productIds.length > 0) {
      const images = await db
        .select({ productId: productImagesTable.productId, url: productImagesTable.url })
        .from(productImagesTable)
        .where(and(inArray(productImagesTable.productId, productIds), eq(productImagesTable.isPrimary, true)));
      for (const img of images) {
        imageMap[img.productId] = img.url;
      }

      const ratings = await db
        .select({
          productId: reviewsTable.productId,
          rating: sql<number>`cast(avg(${reviewsTable.rating}) as float)`,
          count: sql<number>`cast(count(*) as int)`,
        })
        .from(reviewsTable)
        .where(inArray(reviewsTable.productId, productIds))
        .groupBy(reviewsTable.productId);
      for (const r of ratings) {
        ratingMap[r.productId] = { rating: r.rating, count: r.count };
      }
    }

    const enriched = products.map((p) => ({
      ...p,
      price: parseFloat(p.price as unknown as string),
      salePrice: p.salePrice ? parseFloat(p.salePrice as unknown as string) : null,
      primaryImage: imageMap[p.id] ?? null,
      rating: ratingMap[p.id]?.rating ?? null,
      reviewCount: ratingMap[p.id]?.count ?? 0,
    }));

    res.json({
      products: enriched,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch products");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/products/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const [product] = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        slug: productsTable.slug,
        price: productsTable.price,
        salePrice: productsTable.salePrice,
        categoryId: productsTable.categoryId,
        categoryName: categoriesTable.name,
        gender: productsTable.gender,
        brand: productsTable.brand,
        description: productsTable.description,
        material: productsTable.material,
        careInstructions: productsTable.careInstructions,
        isFeatured: productsTable.isFeatured,
        isNewArrival: productsTable.isNewArrival,
        tags: productsTable.tags,
        createdAt: productsTable.createdAt,
      })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
      .where(eq(productsTable.id, id));

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const images = await db
      .select()
      .from(productImagesTable)
      .where(eq(productImagesTable.productId, id))
      .orderBy(productImagesTable.sortOrder);

    const variants = await db
      .select()
      .from(productVariantsTable)
      .where(eq(productVariantsTable.productId, id));

    const ratingResult = await db
      .select({
        rating: sql<number>`cast(avg(${reviewsTable.rating}) as float)`,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, id));

    const related = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        slug: productsTable.slug,
        price: productsTable.price,
        salePrice: productsTable.salePrice,
        categoryId: productsTable.categoryId,
        categoryName: categoriesTable.name,
        gender: productsTable.gender,
        brand: productsTable.brand,
        isFeatured: productsTable.isFeatured,
        isNewArrival: productsTable.isNewArrival,
        tags: productsTable.tags,
      })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
      .where(and(eq(productsTable.categoryId, product.categoryId), ne(productsTable.id, id)))
      .limit(8);

    const relatedIds = related.map((r) => r.id);
    let relatedImageMap: Record<number, string | null> = {};
    if (relatedIds.length > 0) {
      const relImgs = await db
        .select({ productId: productImagesTable.productId, url: productImagesTable.url })
        .from(productImagesTable)
        .where(and(inArray(productImagesTable.productId, relatedIds), eq(productImagesTable.isPrimary, true)));
      for (const img of relImgs) {
        relatedImageMap[img.productId] = img.url;
      }
    }

    res.json({
      ...product,
      price: parseFloat(product.price as unknown as string),
      salePrice: product.salePrice ? parseFloat(product.salePrice as unknown as string) : null,
      rating: ratingResult[0]?.rating ?? null,
      reviewCount: ratingResult[0]?.count ?? 0,
      primaryImage: images.find((i) => i.isPrimary)?.url ?? images[0]?.url ?? null,
      images,
      variants,
      relatedProducts: related.map((r) => ({
        ...r,
        price: parseFloat(r.price as unknown as string),
        salePrice: r.salePrice ? parseFloat(r.salePrice as unknown as string) : null,
        primaryImage: relatedImageMap[r.id] ?? null,
        rating: null,
        reviewCount: 0,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch product");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
