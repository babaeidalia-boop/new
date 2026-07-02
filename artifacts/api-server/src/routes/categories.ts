import { Router } from "express";
import { db } from "@workspace/db";
import { categoriesTable } from "@workspace/db";
import { eq, isNull, sql } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { parentId, level } = req.query;
  const where: any[] = [];
  if (parentId !== undefined) {
    if (parentId === "null") {
      where.push(isNull(categoriesTable.parentId));
    } else {
      where.push(eq(categoriesTable.parentId, Number(parentId)));
    }
  }
  if (level !== undefined) {
    where.push(eq(categoriesTable.level, Number(level)));
  }

  const cats = await db.query.categoriesTable.findMany({
    where: where.length ? (t, { and }) => and(...where) : undefined,
    orderBy: (t, { asc }) => [asc(t.level), asc(t.name)],
  });

  const parentIds = cats.map((c) => c.parentId).filter(Boolean) as number[];
  const parents = parentIds.length
    ? await db.query.categoriesTable.findMany({
        where: (t, { inArray }) => inArray(t.id, parentIds),
      })
    : [];

  const productCounts = await db.execute(sql`
    SELECT category_id, COUNT(*) as count FROM products WHERE category_id IS NOT NULL GROUP BY category_id
  `);
  const countMap: Record<number, number> = {};
  for (const row of productCounts.rows as any[]) {
    countMap[row.category_id] = Number(row.count);
  }

  const parentMap = Object.fromEntries(parents.map((p) => [p.id, p.name]));

  return res.json(
    cats.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      level: c.level,
      parentId: c.parentId,
      parentName: c.parentId ? parentMap[c.parentId] : null,
      productCount: countMap[c.id] || 0,
      createdAt: c.createdAt.toISOString(),
    }))
  );
});

async function buildTree(nodes: any[]): Promise<any[]> {
  const map: Record<number, any> = {};
  const roots: any[] = [];
  for (const n of nodes) {
    map[n.id] = { ...n, children: [] };
  }
  for (const n of nodes) {
    if (n.parentId && map[n.parentId]) {
      map[n.parentId].children.push(map[n.id]);
    } else {
      roots.push(map[n.id]);
    }
  }
  return roots;
}

router.get("/tree", async (req, res) => {
  const cats = await db.query.categoriesTable.findMany({
    orderBy: (t, { asc }) => [asc(t.level), asc(t.name)],
  });
  const flat = cats.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    level: c.level,
    parentId: c.parentId,
    children: [],
  }));
  const tree = await buildTree(flat);
  return res.json(tree);
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const cat = await db.query.categoriesTable.findFirst({ where: (t, { eq }) => eq(t.id, id) });
  if (!cat) return res.status(404).json({ error: "Not found" });
  return res.json({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    level: cat.level,
    parentId: cat.parentId,
    parentName: null,
    productCount: 0,
    createdAt: cat.createdAt.toISOString(),
  });
});

router.post("/", async (req, res) => {
  const { name, slug, parentId } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });

  let level = 1;
  if (parentId) {
    const parent = await db.query.categoriesTable.findFirst({ where: (t, { eq }) => eq(t.id, Number(parentId)) });
    if (parent) level = Math.min(parent.level + 1, 3);
  }

  const [cat] = await db
    .insert(categoriesTable)
    .values({ name, slug: slug || null, parentId: parentId ? Number(parentId) : null, level })
    .returning();

  return res.status(201).json({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    level: cat.level,
    parentId: cat.parentId,
    parentName: null,
    productCount: 0,
    createdAt: cat.createdAt.toISOString(),
  });
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, slug, parentId } = req.body;
  const updates: any = {};
  if (name !== undefined) updates.name = name;
  if (slug !== undefined) updates.slug = slug;
  if (parentId !== undefined) updates.parentId = parentId ? Number(parentId) : null;

  const [cat] = await db.update(categoriesTable).set(updates).where(eq(categoriesTable.id, id)).returning();
  if (!cat) return res.status(404).json({ error: "Not found" });
  return res.json({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    level: cat.level,
    parentId: cat.parentId,
    parentName: null,
    productCount: 0,
    createdAt: cat.createdAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  return res.status(204).send();
});

export default router;
