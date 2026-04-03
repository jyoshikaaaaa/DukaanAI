import { Router, type IRouter } from "express";
import { eq, ilike, and, lte, sql } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  CreateProductBody,
  GetProductParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatProduct(p: typeof productsTable.$inferSelect) {
  return {
    ...p,
    currentStock: parseFloat(p.currentStock),
    minStockLevel: parseFloat(p.minStockLevel),
    sellingPrice: parseFloat(p.sellingPrice),
    costPrice: parseFloat(p.costPrice),
  };
}

router.get("/products", async (req, res): Promise<void> => {
  const query = ListProductsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions = [eq(productsTable.isActive, true)];

  if (query.data.search) {
    conditions.push(
      ilike(productsTable.name, `%${query.data.search}%`) as typeof conditions[0]
    );
  }
  if (query.data.category) {
    conditions.push(eq(productsTable.category, query.data.category) as typeof conditions[0]);
  }
  if (query.data.lowStock === true || query.data.lowStock === ("true" as unknown)) {
    conditions.push(
      sql`${productsTable.currentStock}::numeric <= ${productsTable.minStockLevel}::numeric` as unknown as typeof conditions[0]
    );
  }

  const products = await db
    .select()
    .from(productsTable)
    .where(and(...conditions))
    .orderBy(productsTable.name);

  res.json(products.map(formatProduct));
});

router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db
    .insert(productsTable)
    .values({
      name: parsed.data.name,
      nameEn: parsed.data.nameEn,
      category: parsed.data.category ?? null,
      unit: parsed.data.unit ?? "pieces",
      customUnit: parsed.data.customUnit ?? null,
      sellingPrice: String(parsed.data.sellingPrice),
      costPrice: String(parsed.data.costPrice),
      currentStock: String(parsed.data.currentStock),
      minStockLevel: String(parsed.data.minStockLevel),
      imageUrl: parsed.data.imageUrl ?? null,
    })
    .returning();

  res.status(201).json(formatProduct(product));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.id));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
  if (parsed.data.nameEn !== undefined) updateData.nameEn = parsed.data.nameEn;
  if (parsed.data.category !== undefined) updateData.category = parsed.data.category;
  if (parsed.data.unit !== undefined) updateData.unit = parsed.data.unit;
  if (parsed.data.customUnit !== undefined) updateData.customUnit = parsed.data.customUnit;
  if (parsed.data.sellingPrice !== undefined) updateData.sellingPrice = String(parsed.data.sellingPrice);
  if (parsed.data.costPrice !== undefined) updateData.costPrice = String(parsed.data.costPrice);
  if (parsed.data.currentStock !== undefined) updateData.currentStock = String(parsed.data.currentStock);
  if (parsed.data.minStockLevel !== undefined) updateData.minStockLevel = String(parsed.data.minStockLevel);
  if (parsed.data.imageUrl !== undefined) updateData.imageUrl = parsed.data.imageUrl;
  if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;

  const [product] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .update(productsTable)
    .set({ isActive: false })
    .where(eq(productsTable.id, params.data.id));

  res.status(204).send();
});

export default router;
