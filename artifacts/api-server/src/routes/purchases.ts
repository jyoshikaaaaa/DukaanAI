import { Router, type IRouter } from "express";
import { eq, gte, lte, and, ilike } from "drizzle-orm";
import { db, purchasesTable, productsTable } from "@workspace/db";
import {
  ListPurchasesQueryParams,
  CreatePurchaseBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatPurchase(p: typeof purchasesTable.$inferSelect) {
  return {
    ...p,
    totalAmount: parseFloat(p.totalAmount),
    items: Array.isArray(p.items) ? p.items : [],
  };
}

router.get("/purchases", async (req, res): Promise<void> => {
  const query = ListPurchasesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions: ReturnType<typeof eq>[] = [];
  if (query.data.startDate) {
    conditions.push(gte(purchasesTable.createdAt, new Date(query.data.startDate)) as ReturnType<typeof eq>);
  }
  if (query.data.endDate) {
    conditions.push(lte(purchasesTable.createdAt, new Date(query.data.endDate)) as ReturnType<typeof eq>);
  }
  if (query.data.supplier) {
    conditions.push(ilike(purchasesTable.supplierName, `%${query.data.supplier}%`) as ReturnType<typeof eq>);
  }

  const purchases = conditions.length > 0
    ? await db.select().from(purchasesTable).where(and(...conditions)).orderBy(purchasesTable.createdAt)
    : await db.select().from(purchasesTable).orderBy(purchasesTable.createdAt);

  res.json(purchases.map(formatPurchase));
});

router.post("/purchases", async (req, res): Promise<void> => {
  const parsed = CreatePurchaseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let totalAmount = 0;
  const enrichedItems: unknown[] = [];

  for (const item of parsed.data.items) {
    let productId = item.productId;
    let product: typeof productsTable.$inferSelect | undefined;

    if (productId) {
      const [found] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
      product = found;
    }

    // Auto-create product if not found and createNewProducts is true or productName is provided
    if (!product && (parsed.data.createNewProducts || item.productName)) {
      const pName = item.productName || `Product ${Date.now()}`;
      const [created] = await db
        .insert(productsTable)
        .values({
          name: pName,
          nameEn: pName,
          unit: item.unit || "pieces",
          sellingPrice: String(item.sellingPrice || item.costPerUnit * 1.2),
          costPrice: String(item.costPerUnit),
          currentStock: "0",
          minStockLevel: "5",
        })
        .returning();
      product = created;
      productId = created.id;
    }

    if (!product || !productId) {
      res.status(404).json({ error: `Product not found. Provide productId or productName.` });
      return;
    }

    const itemTotal = item.quantity * item.costPerUnit;
    totalAmount += itemTotal;

    enrichedItems.push({
      productId,
      productName: product.name,
      quantity: item.quantity,
      unit: product.unit,
      costPerUnit: item.costPerUnit,
      totalCost: itemTotal,
    });

    const newStock = parseFloat(product.currentStock) + item.quantity;
    await db
      .update(productsTable)
      .set({
        currentStock: String(newStock),
        costPrice: String(item.costPerUnit),
        // Update selling price if provided
        ...(item.sellingPrice ? { sellingPrice: String(item.sellingPrice) } : {}),
      })
      .where(eq(productsTable.id, productId));
  }

  const [purchase] = await db
    .insert(purchasesTable)
    .values({
      supplierName: parsed.data.supplierName ?? null,
      items: enrichedItems,
      totalAmount: String(totalAmount),
      invoiceNumber: parsed.data.invoiceNumber ?? null,
      notes: parsed.data.notes ?? null,
      voiceInput: parsed.data.voiceInput ?? null,
      language: parsed.data.language ?? null,
    })
    .returning();

  res.status(201).json(formatPurchase(purchase));
});

export default router;
