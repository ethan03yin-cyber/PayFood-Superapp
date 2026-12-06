import { getAuth } from "@clerk/express";
import { GetWalletResponse } from "@workspace/api-zod";
import { db, walletsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/wallet", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  const [createdWallet] = await db
    .insert(walletsTable)
    .values({ clerkUserId: userId })
    .onConflictDoNothing({ target: walletsTable.clerkUserId })
    .returning();

  const [wallet] = createdWallet
    ? [createdWallet]
    : await db
        .select()
        .from(walletsTable)
        .where(eq(walletsTable.clerkUserId, userId));

  if (!wallet) {
    res.status(500).json({ error: "Wallet could not be loaded." });
    return;
  }

  res.json(GetWalletResponse.parse({ balance: wallet.balanceCents / 100 }));
});

export default router;
