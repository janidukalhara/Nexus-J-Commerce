import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { supportTicketsTable } from "@workspace/db/schema";
import { eq, and, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

router.get("/support/tickets", async (req, res) => {
  try {
    const { sessionId, status } = req.query as Record<string, string>;
    const conditions = [];

    if (sessionId) conditions.push(eq(supportTicketsTable.sessionId, sessionId));
    if (status) conditions.push(eq(supportTicketsTable.status, status));

    const tickets = await db.select().from(supportTicketsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(supportTicketsTable.createdAt);

    res.json(tickets);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch tickets");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/support/tickets", async (req, res) => {
  try {
    const { sessionId, userId, category, subject, description, priority, orderId, customerName, customerEmail } = req.body;
    if (!sessionId || !category || !subject || !description || !priority || !customerName || !customerEmail) {
      return res.status(400).json({ message: "All required fields must be provided" });
    }

    const ticketNumber = `TKT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const [ticket] = await db.insert(supportTicketsTable).values({
      ticketNumber,
      sessionId,
      userId: userId ?? null,
      category,
      subject,
      description,
      status: "open",
      priority,
      orderId: orderId ?? null,
      customerName,
      customerEmail,
    }).returning();

    res.status(201).json(ticket);
  } catch (err) {
    req.log.error({ err }, "Failed to create ticket");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/support/tickets/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [ticket] = await db.select().from(supportTicketsTable).where(eq(supportTicketsTable.id, id));
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    res.json(ticket);
  } catch (err) {
    req.log.error({ err }, "Failed to get ticket");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/support/tickets/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, assignedTo, resolution, priority } = req.body;

    const updates: Partial<typeof supportTicketsTable.$inferSelect> = { updatedAt: new Date() };
    if (status !== undefined) updates.status = status;
    if (assignedTo !== undefined) updates.assignedTo = assignedTo;
    if (resolution !== undefined) updates.resolution = resolution;
    if (priority !== undefined) updates.priority = priority;

    const [updated] = await db.update(supportTicketsTable).set(updates).where(eq(supportTicketsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ message: "Ticket not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update ticket");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
