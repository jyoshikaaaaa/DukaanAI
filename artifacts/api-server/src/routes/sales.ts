import { Router, type IRouter } from "express";
import { eq, gte, lte, and, sql } from "drizzle-orm";
import { db, salesTable, productsTable, customersTable } from "@workspace/db";
import {
  ListSalesQueryParams,
  CreateSaleBody,
  GetSaleParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatSale(s: typeof salesTable.$inferSelect) {
  return {
    ...s,
    totalAmount: parseFloat(s.totalAmount),
    paidAmount: parseFloat(s.paidAmount),
    creditAmount: parseFloat(s.creditAmount),
    items: Array.isArray(s.items) ? s.items : [],
  };
}

router.get("/sales", async (req, res): Promise<void> => {
  const query = ListSalesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions: ReturnType<typeof eq>[] = [];
  if (query.data.startDate) {
    conditions.push(gte(salesTable.createdAt, new Date(query.data.startDate)) as ReturnType<typeof eq>);
  }
  if (query.data.endDate) {
    conditions.push(lte(salesTable.createdAt, new Date(query.data.endDate)) as ReturnType<typeof eq>);
  }
  if (query.data.paymentMode) {
    conditions.push(eq(salesTable.paymentMode, query.data.paymentMode) as ReturnType<typeof eq>);
  }

  const sales = conditions.length > 0
    ? await db.select().from(salesTable).where(and(...conditions)).orderBy(salesTable.createdAt)
    : await db.select().from(salesTable).orderBy(salesTable.createdAt);

  res.json(sales.map(formatSale));
});

router.post("/sales", async (req, res): Promise<void> => {
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let totalAmount = 0;
  const enrichedItems: unknown[] = [];

  for (const item of parsed.data.items) {
    const [product] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, item.productId));

    if (!product) {
      res.status(404).json({ error: `Product ${item.productId} not found` });
      return;
    }

    const itemTotal = item.quantity * item.pricePerUnit;
    totalAmount += itemTotal;

    enrichedItems.push({
      productId: item.productId,
      productName: product.name,
      quantity: item.quantity,
      unit: product.unit,
      pricePerUnit: item.pricePerUnit,
      totalAmount: itemTotal,
    });

    const newStock = parseFloat(product.currentStock) - item.quantity;
    await db
      .update(productsTable)
      .set({ currentStock: String(Math.max(0, newStock)) })
      .where(eq(productsTable.id, item.productId));
  }

  const creditAmount = Math.max(0, totalAmount - parsed.data.paidAmount);

  // Find or create customer by name for credit sales
  let customerId = parsed.data.customerId ?? null;
  if (parsed.data.paymentMode === "credit" && parsed.data.customerName && !customerId) {
    const existing = await db.select().from(customersTable).where(eq(customersTable.name, parsed.data.customerName));
    if (existing.length > 0) {
      customerId = existing[0].id;
    } else {
      const [newCustomer] = await db.insert(customersTable).values({ name: parsed.data.customerName }).returning();
      customerId = newCustomer.id;
    }
  }

  const [sale] = await db
    .insert(salesTable)
    .values({
      customerId,
      customerName: parsed.data.customerName ?? null,
      items: enrichedItems,
      totalAmount: String(totalAmount),
      paidAmount: String(parsed.data.paidAmount),
      creditAmount: String(creditAmount),
      paymentMode: parsed.data.paymentMode,
      notes: parsed.data.notes ?? null,
      voiceInput: parsed.data.voiceInput ?? null,
      language: parsed.data.language ?? null,
    })
    .returning();

  if (customerId && creditAmount > 0) {
    await db
      .update(customersTable)
      .set({
        totalCredit: sql`${customersTable.totalCredit}::numeric + ${String(creditAmount)}`,
        pendingBalance: sql`${customersTable.pendingBalance}::numeric + ${String(creditAmount)}`,
      })
      .where(eq(customersTable.id, customerId));
  }

  res.status(201).json(formatSale(sale));
});

router.get("/sales/:id", async (req, res): Promise<void> => {
  const params = GetSaleParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, params.data.id));
  if (!sale) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  res.json(formatSale(sale));
});

export default router;
