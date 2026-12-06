import { clerkClient, getAuth } from "@clerk/express";
import type { RequestHandler } from "express";

export async function isOwnerUser(userId: string | null | undefined): Promise<boolean> {
  const configuredEmail = process.env.PAYFOOD_OWNER_EMAIL?.trim().toLowerCase();
  if (!userId || !configuredEmail) return false;

  const user = await clerkClient.users.getUser(userId);
  return user.emailAddresses.some(
    (email) =>
      email.emailAddress.trim().toLowerCase() === configuredEmail &&
      email.verification?.status === "verified",
  );
}

export const requireOwner: RequestHandler = async (req, res, next): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  try {
    if (await isOwnerUser(userId)) {
      next();
      return;
    }
  } catch {
    res.status(503).json({ error: "Owner access could not be checked right now." });
    return;
  }

  res.status(403).json({ error: "Owner access required." });
};
