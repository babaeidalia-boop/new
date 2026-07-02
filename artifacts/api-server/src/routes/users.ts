import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, ordersTable, discountsTable } from "@workspace/db";
import { eq, ilike, and, sql } from "drizzle-orm";

const router = Router();

function generateCode() {
  return "DC-" + Math.random().toString(36).substring(2, 8).toUpperCase();
}

async function getUserFull(id: number) {
  const user = await db.query.usersTable.findFirst({ where: (t, { eq }) => eq(t.id, id) });
  if (!user) return null;

  const orders = await db.query.ordersTable.findMany({ where: (t, { eq }) => eq(t.userId, id) });
  const totalOrders = orders.length;
  const totalSpent = orders.reduce((sum, o) => sum + Number(o.total), 0);
  const sortedOrders = orders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const lastOrderDate = sortedOrders[0]?.createdAt?.toISOString() || null;

  const discounts = await db.query.discountsTable.findMany({ where: (t, { eq }) => eq(t.userId, id) });

  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    totalOrders,
    totalSpent,
    lastOrderDate,
    createdAt: user.createdAt.toISOString(),
    discounts: discounts.map((d) => ({
      id: d.id,
      code: d.code,
      type: d.type,
      value: Number(d.value),
      userId: d.userId,
      usedAt: d.usedAt?.toISOString() || null,
      expiresAt: d.expiresAt?.toISOString() || null,
      createdAt: d.createdAt.toISOString(),
    })),
  };
}

router.get("/", async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const search = req.query.search as string | undefined;
  const inactiveDays = req.query.inactiveDays ? Number(req.query.inactiveDays) : undefined;

  const allUsers = await db.query.usersTable.findMany({
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  let users = allUsers;
  if (search) {
    const q = search.toLowerCase();
    users = users.filter((u) => u.name.toLowerCase().includes(q) || u.phone.includes(q));
  }

  if (inactiveDays) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - inactiveDays);

    const recentOrders = await db.query.ordersTable.findMany({
      where: (t, { gte }) => gte(t.createdAt, cutoff),
    });
    const activeUserIds = new Set(recentOrders.map((o) => o.userId).filter(Boolean));
    users = users.filter((u) => !activeUserIds.has(u.id));
  }

  const total = users.length;
  const totalPages = Math.ceil(total / limit);
  const paged = users.slice((page - 1) * limit, page * limit);

  const allOrders = await db.query.ordersTable.findMany();
  const ordersByUser: Record<number, any[]> = {};
  for (const o of allOrders) {
    if (o.userId) {
      if (!ordersByUser[o.userId]) ordersByUser[o.userId] = [];
      ordersByUser[o.userId].push(o);
    }
  }

  const items = paged.map((user) => {
    const userOrders = ordersByUser[user.id] || [];
    const totalOrders = userOrders.length;
    const totalSpent = userOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const sortedOrders = userOrders.sort((a: any, b: any) => b.createdAt.getTime() - a.createdAt.getTime());
    const lastOrderDate = sortedOrders[0]?.createdAt?.toISOString() || null;
    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      totalOrders,
      totalSpent,
      lastOrderDate,
      createdAt: user.createdAt.toISOString(),
      discounts: [],
    };
  });

  return res.json({ items, total, page, limit, totalPages });
});

router.get("/export", async (req, res) => {
  const inactiveDays = req.query.inactiveDays ? Number(req.query.inactiveDays) : undefined;

  const allUsers = await db.query.usersTable.findMany({
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  let users = allUsers;

  if (inactiveDays) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - inactiveDays);
    const recentOrders = await db.query.ordersTable.findMany({
      where: (t, { gte }) => gte(t.createdAt, cutoff),
    });
    const activeUserIds = new Set(recentOrders.map((o) => o.userId).filter(Boolean));
    users = users.filter((u) => !activeUserIds.has(u.id));
  }

  const allOrders = await db.query.ordersTable.findMany();
  const ordersByUser: Record<number, any[]> = {};
  for (const o of allOrders) {
    if (o.userId) {
      if (!ordersByUser[o.userId]) ordersByUser[o.userId] = [];
      ordersByUser[o.userId].push(o);
    }
  }

  const header = ["نام", "تلفن", "ایمیل", "نقش", "فعال", "تعداد سفارش", "مجموع خرید (تومان)", "تاریخ عضویت"];
  const rows = users.map((u) => {
    const userOrders = ordersByUser[u.id] || [];
    const totalSpent = userOrders.reduce((sum: number, o: any) => sum + Number(o.total), 0);
    const roleMap: Record<string, string> = {
      super_admin: "سوپر ادمین",
      order_admin: "مدیر سفارش",
      customer: "مشتری",
    };
    return [
      u.name,
      u.phone,
      u.email || "",
      roleMap[u.role] || u.role,
      u.isActive ? "بله" : "خیر",
      userOrders.length,
      totalSpent.toLocaleString("fa-IR"),
      new Date(u.createdAt).toLocaleDateString("fa-IR"),
    ];
  });

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="users-${Date.now()}.csv"`);
  return res.send("\uFEFF" + csv);
});

router.post("/bulk-discount", async (req, res) => {
  const { type, value, expiresAt, inactiveDays, percent } = req.body;
  if (!type || value === undefined) {
    return res.status(400).json({ error: "type and value are required" });
  }

  const allUsers = await db.query.usersTable.findMany({
    where: (t, { eq }) => eq(t.isActive, true),
  });

  let targetUsers = allUsers;

  if (inactiveDays) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(inactiveDays));
    const recentOrders = await db.query.ordersTable.findMany({
      where: (t, { gte }) => gte(t.createdAt, cutoff),
    });
    const activeUserIds = new Set(recentOrders.map((o) => o.userId).filter(Boolean));
    targetUsers = targetUsers.filter((u) => !activeUserIds.has(u.id));
  }

  if (percent && percent < 100) {
    const count = Math.ceil((targetUsers.length * Number(percent)) / 100);
    targetUsers = targetUsers.sort(() => Math.random() - 0.5).slice(0, count);
  }

  const created = [];
  for (const user of targetUsers) {
    const [d] = await db
      .insert(discountsTable)
      .values({
        code: generateCode(),
        type,
        value: String(value),
        userId: user.id,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      })
      .returning();
    created.push(d);
  }

  return res.status(201).json({ sent: created.length, discounts: created });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const user = await getUserFull(id);
  if (!user) return res.status(404).json({ error: "Not found" });
  return res.json(user);
});

router.post("/:id/send-discount", async (req, res) => {
  const userId = Number(req.params.id);
  const { type, value, expiresAt } = req.body;
  if (!type || value === undefined) return res.status(400).json({ error: "type and value are required" });

  const [discount] = await db
    .insert(discountsTable)
    .values({
      code: generateCode(),
      type,
      value: String(value),
      userId,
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
