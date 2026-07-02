import { Router } from "express";
import { db } from "@workspace/db";
import { discountsTable } from "@workspace/db";

const router = Router();

router.get("/", async (req, res) => {
  const discounts = await db.query.discountsTable.findMany({
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });
  return res.json(
    discounts.map((d) => ({
      id: d.id,
      code: d.code,
      type: d.type,
      value: Number(d.value),
      userId: d.userId,
      usedAt: d.usedAt?.toISOString() || null,
      expiresAt: d.expiresAt?.toISOString() || null,
      createdAt: d.createdAt.toISOString(),
    }))
  );
});

router.post("/", async (req, res) => {
  const { code, type, value, userId, expiresAt } = req.body;
  if (!code || !type || value === undefined) return res.status(400).json({ error: "code, type, value are required" });

  const [discount] = await db
    .insert(discountsTable)
    .values({
      code,
      type,
      value: String(value),
      userId: userId ? Number(userId) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    })
    .returning();

  return res.status(201).json({
    id: discount.id,
    code: discount.code,
    type: discount.type,
    value: Number(discount.value),
    userId: discount.userId,
    usedAt: null,
    expiresAt: discount.expiresAt?.toISOString() || null,
    createdAt: discount.createdAt.toISOString(),
  });
});

export default router;
