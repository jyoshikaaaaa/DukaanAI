import { Router, type IRouter } from "express";
import { eq, ilike } from "drizzle-orm";
import { db, customersTable, creditEntriesTable } from "@workspace/db";
import {
  ListCustomersQueryParams,
  CreateCustomerBody,
  GetCustomerParams,
  ListCustomerCreditEntriesParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatCustomer(c: typeof customersTable.$inferSelect) {
  return {
    ...c,
    totalCredit: parseFloat(c.totalCredit),
    totalPaid: parseFloat(c.totalPaid),
    pendingBalance: parseFloat(c.pendingBalance),
  };
}

function formatCreditEntry(e: typeof creditEntriesTable.$inferSelect) {
  return {
    ...e,
    amount: parseFloat(e.amount),
    paidAmount: parseFloat(e.paidAmount),
    pendingAmount: parseFloat(e.pendingAmount),
  };
}

router.get("/customers", async (req, res): Promise<void> => {
  const query = ListCustomersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const customers = query.data.search
    ? await db.select().from(customersTable).where(ilike(customersTable.name, `%${query.data.search}%`)).orderBy(customersTable.name)
    : await db.select().from(customersTable).orderBy(customersTable.name);

  res.json(customers.map(formatCustomer));
});

router.post("/customers", async (req, res): Promise<void> => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [customer] = await db
    .insert(customersTable)
    .values({
      name: parsed.data.name,
      phone: parsed.data.phone ?? null,
    })
    .returning();

  res.status(201).json(formatCustomer(customer));
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const params = GetCustomerParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, params.data.id));
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.json(formatCustomer(customer));
});

router.get("/customers/:id/credit-entries", async (req, res): Promise<void> => {
  const params = ListCustomerCreditEntriesParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const entries = await db
    .select()
    .from(creditEntriesTable)
    .where(eq(creditEntriesTable.customerId, params.data.id))
    .orderBy(creditEntriesTable.createdAt);

  res.json(entries.map(formatCreditEntry));
});

export default router;
