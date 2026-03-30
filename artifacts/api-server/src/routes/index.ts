import { Router, type IRouter } from "express";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import productsRouter from "./products";
import cartRouter from "./cart";
import wishlistRouter from "./wishlist";
import ordersRouter from "./orders";
import reviewsRouter from "./reviews";
import authRouter from "./auth";
import accountRouter from "./account";
import adminRouter from "./admin";
import supportRouter from "./support";
import promotionsRouter from "./promotions";
import recommendationsRouter from "./recommendations";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(accountRouter);
router.use(adminRouter);
router.use(categoriesRouter);
router.use(productsRouter);
router.use(recommendationsRouter);
router.use(cartRouter);
router.use(wishlistRouter);
router.use(ordersRouter);
router.use(reviewsRouter);
router.use(supportRouter);
router.use(promotionsRouter);

export default router;
