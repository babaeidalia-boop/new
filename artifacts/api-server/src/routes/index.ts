import { Router, type IRouter } from "express";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import sizesRouter from "./sizes";
import productsRouter from "./products";
import ordersRouter from "./orders";
import usersRouter from "./users";
import discountsRouter from "./discounts";
import dashboardRouter from "./dashboard";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/categories", categoriesRouter);
router.use("/sizes", sizesRouter);
router.use("/products", productsRouter);
router.use("/orders", ordersRouter);
router.use("/users", usersRouter);
router.use("/discounts", discountsRouter);
router.use("/dashboard", dashboardRouter);

export default router;
