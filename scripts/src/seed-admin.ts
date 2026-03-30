import { db } from "@workspace/db";
import { usersTable, promotionsTable } from "@workspace/db/schema";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";

async function seedAdmin() {
  console.log("Seeding admin user and promotions...");

  // Create admin user
  const adminEmail = "admin@nexusj.com";
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, adminEmail)).limit(1);

  if (existing.length === 0) {
    const passwordHash = await bcrypt.hash("Admin@123", 12);
    await db.insert(usersTable).values({
      email: adminEmail,
      passwordHash,
      firstName: "Admin",
      lastName: "Nexus J",
      role: "admin",
    });
    console.log("✅ Admin user created: admin@nexusj.com / Admin@123");
  } else {
    console.log("Admin user already exists");
  }

  // Create support user
  const supportEmail = "support@nexusj.com";
  const existingSupport = await db.select().from(usersTable).where(eq(usersTable.email, supportEmail)).limit(1);
  if (existingSupport.length === 0) {
    const passwordHash = await bcrypt.hash("Support@123", 12);
    await db.insert(usersTable).values({
      email: supportEmail,
      passwordHash,
      firstName: "Support",
      lastName: "Team",
      role: "support",
    });
    console.log("✅ Support user created: support@nexusj.com / Support@123");
  }

  // Seed promotions
  const existingPromos = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(promotionsTable);
  if (existingPromos[0].count === 0) {
    await db.insert(promotionsTable).values([
      {
        code: "WELCOME10",
        title: "Welcome Gift",
        description: "10% off your first order",
        discountType: "percentage",
        discountValue: "10",
        minOrderValue: null,
        maxUses: null,
        isActive: true,
        expiresAt: null,
      },
      {
        code: "NEXUS20",
        title: "Nexus J Special",
        description: "20% off orders over $200",
        discountType: "percentage",
        discountValue: "20",
        minOrderValue: "200",
        maxUses: 100,
        isActive: true,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      },
      {
        code: "FREESHIP",
        title: "Free Shipping",
        description: "$50 off any order",
        discountType: "fixed",
        discountValue: "50",
        minOrderValue: "100",
        maxUses: null,
        isActive: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
      {
        code: "SUMMER30",
        title: "Summer Sale",
        description: "30% off selected items",
        discountType: "percentage",
        discountValue: "30",
        minOrderValue: "300",
        maxUses: 50,
        isActive: true,
        expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      },
    ]);
    console.log("✅ Promotions seeded");
  } else {
    console.log("Promotions already seeded");
  }

  console.log("Done.");
  process.exit(0);
}

seedAdmin().catch(err => { console.error(err); process.exit(1); });
