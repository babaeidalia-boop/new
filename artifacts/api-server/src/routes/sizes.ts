import { Router } from "express";
import { db } from "@workspace/db";
import { sizesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const sizes = await db.query.sizesTable.findMany({ orderBy: (t, { asc }) => [asc(t.name)] });
  return res.json(sizes.map((s) => ({ id: s.id, name: s.name, createdAt: s.createdAt.toISOString() })));
});

router.post("/", async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });
  const [size] = await db.insert(sizesTable).values({ name }).returning();
  return res.status(201).json({ id: size.id, name: size.name, createdAt: size.createdAt.toISOString() });
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(sizesTable).where(eq(sizesTable.id, id));
  return res.status(204).send();
});

export default router;
