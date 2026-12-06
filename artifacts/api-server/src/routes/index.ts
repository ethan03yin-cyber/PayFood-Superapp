import { Router, type IRouter } from "express";
import healthRouter from "./health";
import promotionsRouter from "./promotions";
import walletRouter from "./wallet";

const router: IRouter = Router();

router.use(healthRouter);
router.use(promotionsRouter);
router.use(walletRouter);

export default router;
