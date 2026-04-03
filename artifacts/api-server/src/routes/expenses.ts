import { Router, type IRouter } from "express";
import { eq, gte, lte, and, sql } from "drizzle-orm";
import { db, expensesTable } from "@workspace/db";
import {
  ListExpensesQueryParams,
  CreateExpenseBody,
  DeleteExpenseParams,
  GetExpenseSummaryQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatExpense(e: typeof expensesTable.$inferSelect) {
  return {
    ...e,
    amount: parseFloat(e.amount),
  };
}

router.get("/expenses", async (req, res): Promise<void> => {
  const query = ListExpensesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions: ReturnType<typeof eq>[] = [];
  if (query.data.startDate) {
    conditions.push(gte(expensesTable.createdAt, new Date(query.data.startDate)) as ReturnType<typeof eq>);
  }
  if (query.data.endDate) {
    conditions.push(lte(expensesTable.createdAt, new Date(query.data.endDate)) as ReturnType<typeof eq>);
  }
  if (query.data.category) {
    conditions.push(eq(expensesTable.category, query.data.category) as ReturnType<typeof eq>);
  }

  const expenses = conditions.length > 0
    ? await db.select().from(expensesTable).where(and(...conditions)).orderBy(expensesTable.createdAt)
    : await db.select().from(expensesTable).orderBy(expensesTable.createdAt);

  res.json(expenses.map(formatExpense));
});

router.post("/expenses", async (req, res): Promise<void> => {
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [expense] = await db
    .insert(expensesTable)
    .values({
      amount: String(parsed.data.amount),
      category: parsed.data.category,
      description: parsed.data.description ?? null,
      voiceInput: parsed.data.voiceInput ?? null,
    })
    .returning();

  res.status(201).json(formatExpense(expense));
});

router.delete("/expenses/:id", async (req, res): Promise<void> => {
  const params = DeleteExpenseParams.safeParse({
    id: parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(expensesTable).where(eq(expensesTable.id, params.data.id));
  res.status(204).send();
});

router.get("/expenses/summary", async (req, res): Promise<void> => {
  const query = GetExpenseSummaryQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const period = query.data.period || "month";
  let startDate: Date;
  const now = new Date();

  if (period === "day") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === "week") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const expenses = await db
    .select()
    .from(expensesTable)
    .where(gte(expensesTable.createdAt, startDate));

  const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const byCategory: Record<string, number> = {};
  for (const e of expenses) {
    byCategory[e.category] = (byCategory[e.category] || 0) + parseFloat(e.amount);
  }

  res.json({
    totalExpenses,
    byCategory: Object.entries(byCategory).map(([category, total]) => ({ category, total })),
    period,
  });
});

export default router;
