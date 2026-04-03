import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import customersRouter from "./customers";
import salesRouter from "./sales";
import purchasesRouter from "./purchases";
import creditRouter from "./credit";
import expensesRouter from "./expenses";
import remindersRouter from "./reminders";
import insightsRouter from "./insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(customersRouter);
router.use(salesRouter);
router.use(purchasesRouter);
router.use(creditRouter);
router.use(expensesRouter);
router.use(remindersRouter);
router.use(insightsRouter);

export default router;
