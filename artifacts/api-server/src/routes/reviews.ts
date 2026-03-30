import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { reviewsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/products/:productId/reviews", async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    if (isNaN(productId)) return res.status(400).json({ message: "Invalid product ID" });

    const reviews = await db
      .select()
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, productId))
      .orderBy(reviewsTable.createdAt);

    res.json(reviews);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch reviews");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/products/:productId/reviews", async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    if (isNaN(productId)) return res.status(400).json({ message: "Invalid product ID" });

    const { authorName, rating, title, body, sessionId } = req.body;
    if (!authorName || !rating || !body || !sessionId) {
      return res.status(400).json({ message: "authorName, rating, body, and sessionId required" });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const [review] = await db
      .insert(reviewsTable)
      .values({ productId, authorName, rating, title: title ?? null, body, sessionId })
      .returning();

    res.status(201).json(review);
  } catch (err) {
    req.log.error({ err }, "Failed to create review");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
