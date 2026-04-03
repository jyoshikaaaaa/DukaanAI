import { Router, type IRouter } from "express";
import { eq, lte, sql } from "drizzle-orm";
import { db, remindersTable, productsTable } from "@workspace/db";
import { DismissReminderParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function syncReminders(): Promise<void> {
  // Get all low-stock products
  const lowStockProducts = await db
    .select()
    .from(productsTable)
    .where(
      sql`${productsTable.currentStock}::numeric <= ${productsTable.minStockLevel}::numeric AND ${productsTable.isActive} = true`
    );

  for (const product of lowStockProducts) {
    const stock = parseFloat(product.currentStock);
    const min = parseFloat(product.minStockLevel);
    const severity = stock === 0 ? "critical" : stock <= min * 0.5 ? "high" : "medium";

    // Check if reminder already exists and is not dismissed
    const existing = await db
      .select()
      .from(remindersTable)
      .where(
        sql`${remindersTable.productId} = ${product.id} AND ${remindersTable.isDismissed} = false AND ${remindersTable.type} = 'low_stock'`
      );

    if (existing.length === 0) {
      await db.insert(remindersTable).values({
        type: "low_stock",
        title: `Low Stock: ${product.name}`,
        message: `${product.name} has only ${stock} ${product.unit} left. Reorder soon.`,
        productId: product.id,
        productName: product.name,
        severity,
        isDismissed: false,
      });
    } else {
      // Update severity if stock changed
      await db
        .update(remindersTable)
        .set({ severity })
        .where(eq(remindersTable.id, existing[0].id));
    }
  }
}

router.get("/reminders", async (req, res): Promise<void> => {
  await syncReminders();

  const reminders = await db
    .select()
    .from(remindersTable)
    .where(eq(remindersTable.isDismissed, false))
    .orderBy(remindersTable.createdAt);

  res.json(reminders);
});

router.post("/reminders/:id/dismiss", async (req, res): Promise<void> => {
  const params = DismissReminderParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [reminder] = await db
    .update(remindersTable)
    .set({ isDismissed: true })
    .where(eq(remindersTable.id, params.data.id))
    .returning();

  if (!reminder) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  res.json(reminder);
});

export default router;
