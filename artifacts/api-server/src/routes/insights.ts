import { Router, type IRouter } from "express";
import { gte, sql, desc } from "drizzle-orm";
import { db, salesTable, expensesTable, customersTable, productsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/insights/dashboard", async (req, res): Promise<void> => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);

  const todaySalesRows = await db
    .select({ total: sql<string>`COALESCE(SUM(${salesTable.totalAmount}::numeric), 0)` })
    .from(salesTable)
    .where(gte(salesTable.createdAt, todayStart));

  const weekSalesRows = await db
    .select({ total: sql<string>`COALESCE(SUM(${salesTable.totalAmount}::numeric), 0)` })
    .from(salesTable)
    .where(gte(salesTable.createdAt, weekStart));

  const todayExpensesRows = await db
    .select({ total: sql<string>`COALESCE(SUM(${expensesTable.amount}::numeric), 0)` })
    .from(expensesTable)
    .where(gte(expensesTable.createdAt, todayStart));

  const creditRows = await db
    .select({ total: sql<string>`COALESCE(SUM(${customersTable.pendingBalance}::numeric), 0)` })
    .from(customersTable);

  const lowStockRows = await db
    .select({ count: sql<string>`COUNT(*)` })
    .from(productsTable)
    .where(sql`${productsTable.currentStock}::numeric <= ${productsTable.minStockLevel}::numeric AND ${productsTable.isActive} = true`);

  const todaySales = parseFloat(todaySalesRows[0]?.total || "0");
  const weekSales = parseFloat(weekSalesRows[0]?.total || "0");
  const todayExpenses = parseFloat(todayExpensesRows[0]?.total || "0");
  const totalPendingCredit = parseFloat(creditRows[0]?.total || "0");
  const lowStockCount = parseInt(lowStockRows[0]?.count || "0");
  const todayProfit = todaySales - todayExpenses;

  res.json({
    todaySales,
    todayExpenses,
    todayProfit,
    totalPendingCredit,
    weekSales,
    lowStockCount,
  });
});

router.get("/insights/products", async (req, res): Promise<void> => {
  const products = await db
    .select()
    .from(productsTable)
    .where(sql`${productsTable.isActive} = true`);

  const reorderList = products
    .filter((p) => parseFloat(p.currentStock) <= parseFloat(p.minStockLevel))
    .map((p) => ({
      id: p.id,
      name: p.name,
      currentStock: parseFloat(p.currentStock),
      minStockLevel: parseFloat(p.minStockLevel),
      unit: p.unit,
    }));

  // Fast movers: high selling price with relatively low stock (proxy for demand)
  const fastMovers = products
    .filter((p) => parseFloat(p.sellingPrice) > 0)
    .sort((a, b) => parseFloat(b.sellingPrice) - parseFloat(a.sellingPrice))
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sellingPrice: parseFloat(p.sellingPrice),
      currentStock: parseFloat(p.currentStock),
      unit: p.unit,
    }));

  // Slow movers: high stock with low price
  const slowMovers = products
    .filter((p) => parseFloat(p.currentStock) > parseFloat(p.minStockLevel) * 2)
    .sort((a, b) => parseFloat(b.currentStock) - parseFloat(a.currentStock))
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sellingPrice: parseFloat(p.sellingPrice),
      currentStock: parseFloat(p.currentStock),
      unit: p.unit,
    }));

  res.json({ fastMovers, slowMovers, reorderList });
});

export default router;
