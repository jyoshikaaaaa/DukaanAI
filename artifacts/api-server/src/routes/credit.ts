import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, creditEntriesTable, customersTable } from "@workspace/db";
import {
  ListCreditEntriesQueryParams,
  CreateCreditEntryBody,
  RepayCreditEntryParams,
  RepayCreditEntryBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatCreditEntry(e: typeof creditEntriesTable.$inferSelect) {
  return {
    ...e,
    amount: parseFloat(e.amount),
    paidAmount: parseFloat(e.paidAmount),
    pendingAmount: parseFloat(e.pendingAmount),
  };
}

router.get("/credit", async (req, res): Promise<void> => {
  const query = ListCreditEntriesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let entries;
  if (query.data.customerId) {
    entries = await db.select().from(creditEntriesTable)
      .where(eq(creditEntriesTable.customerId, query.data.customerId))
      .orderBy(creditEntriesTable.createdAt);
  } else if (query.data.status) {
    entries = await db.select().from(creditEntriesTable)
      .where(eq(creditEntriesTable.status, query.data.status))
      .orderBy(creditEntriesTable.createdAt);
  } else {
    entries = await db.select().from(creditEntriesTable).orderBy(creditEntriesTable.createdAt);
  }

  res.json(entries.map(formatCreditEntry));
});

router.post("/credit", async (req, res): Promise<void> => {
  const parsed = CreateCreditEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let customerId = parsed.data.customerId;
  let customerName = parsed.data.customerName || "";

  if (customerId) {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, customerId));
    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }
    customerName = customer.name;
  } else if (customerName) {
    const existing = await db.select().from(customersTable).where(eq(customersTable.name, customerName));
    if (existing.length > 0) {
      customerId = existing[0].id;
    } else {
      const [newCustomer] = await db.insert(customersTable).values({ name: customerName }).returning();
      customerId = newCustomer.id;
    }
  } else {
    res.status(400).json({ error: "customerId or customerName is required" });
    return;
  }

  const [entry] = await db
    .insert(creditEntriesTable)
    .values({
      customerId: customerId!,
      customerName,
      amount: String(parsed.data.amount),
      paidAmount: "0",
      pendingAmount: String(parsed.data.amount),
      status: "pending",
      description: parsed.data.description ?? null,
      dueDate: parsed.data.dueDate ?? null,
    })
    .returning();

  // Update customer totals
  await db
    .update(customersTable)
    .set({
      totalCredit: sql`${customersTable.totalCredit}::numeric + ${String(parsed.data.amount)}`,
      pendingBalance: sql`${customersTable.pendingBalance}::numeric + ${String(parsed.data.amount)}`,
    })
    .where(eq(customersTable.id, customerId!));

  res.status(201).json(formatCreditEntry(entry));
});

router.post("/credit/:id/repay", async (req, res): Promise<void> => {
  const params = RepayCreditEntryParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = RepayCreditEntryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [entry] = await db.select().from(creditEntriesTable).where(eq(creditEntriesTable.id, params.data.id));
  if (!entry) {
    res.status(404).json({ error: "Credit entry not found" });
    return;
  }

  const currentPaid = parseFloat(entry.paidAmount);
  const newPaid = currentPaid + body.data.amount;
  const newPending = Math.max(0, parseFloat(entry.amount) - newPaid);
  const newStatus = newPending <= 0 ? "paid" : "partial";

  const [updated] = await db
    .update(creditEntriesTable)
    .set({
      paidAmount: String(newPaid),
      pendingAmount: String(newPending),
      status: newStatus,
    })
    .where(eq(creditEntriesTable.id, params.data.id))
    .returning();

  // Update customer balance
  await db
    .update(customersTable)
    .set({
      totalPaid: sql`${customersTable.totalPaid}::numeric + ${String(body.data.amount)}`,
      pendingBalance: sql`GREATEST(0, ${customersTable.pendingBalance}::numeric - ${String(body.data.amount)})`,
    })
    .where(eq(customersTable.id, entry.customerId));

  res.json(formatCreditEntry(updated));
});

export default router;
