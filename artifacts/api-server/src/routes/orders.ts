import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, orderItemsTable, usersTable } from "@workspace/db";
import { eq, ilike, and, gte, lte } from "drizzle-orm";

const router = Router();

function generateOrderNumber() {
  return "ORD-" + Date.now().toString(36).toUpperCase();
}

async function getOrderFull(id: number) {
  const order = await db.query.ordersTable.findFirst({ where: (t, { eq }) => eq(t.id, id) });
  if (!order) return null;

  const items = await db.query.orderItemsTable.findMany({ where: (t, { eq }) => eq(t.orderId, id) });

  let userName: string | null = null;
  let userPhone: string | null = null;
  if (order.userId) {
    const user = await db.query.usersTable.findFirst({ where: (t, { eq }) => eq(t.id, order.userId!) });
    if (user) {
      userName = user.name;
      userPhone = user.phone;
    }
  }

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    userName,
    userPhone,
    status: order.status,
    total: Number(order.total),
    trackingCode: order.trackingCode,
    items: items.map((i) => ({
      id: i.id,
      productId: i.productId,
      productName: i.productName,
      variantId: i.variantId,
      color: i.color,
      sizeName: i.sizeName,
      quantity: i.quantity,
      price: Number(i.price),
    })),
    createdAt: order.createdAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const search = req.query.search as string | undefined;
  const status = req.query.status as string | undefined;
  const dateFrom = req.query.dateFrom as string | undefined;
  const dateTo = req.query.dateTo as string | undefined;

  const allOrders = await db.query.ordersTable.findMany({
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  let filtered = allOrders;
  if (search) filtered = filtered.filter((o) => o.orderNumber.toLowerCase().includes(search.toLowerCase()));
  if (status) filtered = filtered.filter((o) => o.status === status);
  if (dateFrom) filtered = filtered.filter((o) => o.createdAt >= new Date(dateFrom));
  if (dateTo) {
    const to = new Date(dateTo);
    to.setHours(23, 59, 59, 999);
    filtered = filtered.filter((o) => o.createdAt <= to);
  }

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const paged = filtered.slice((page - 1) * limit, page * limit);

  const userIds = paged.map((o) => o.userId).filter(Boolean) as number[];
  const users =
    userIds.length > 0
      ? await db.query.usersTable.findMany({ where: (t, { inArray }) => inArray(t.id, userIds) })
      : [];
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  const items = paged.map((order) => {
    const user = order.userId ? userMap[order.userId] : null;
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      userName: user?.name || null,
      userPhone: user?.phone || null,
      status: order.status,
      total: Number(order.total),
      trackingCode: order.trackingCode,
      items: [],
      createdAt: order.createdAt.toISOString(),
    };
  });

  return res.json({ items, total, page, limit, totalPages });
});

router.get("/export", async (req, res) => {
  const status = req.query.status as string | undefined;
  const dateFrom = req.query.dateFrom as string | undefined;
  const dateTo = req.query.dateTo as string | undefined;

  const allOrders = await db.query.ordersTable.findMany({
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  let filtered = allOrders;
  if (status) filtered = filtered.filter((o) => o.status === status);
  if (dateFrom) filtered = filtered.filter((o) => o.createdAt >= new Date(dateFrom));
  if (dateTo) {
    const to = new Date(dateTo);
    to.setHours(23, 59, 59, 999);
    filtered = filtered.filter((o) => o.createdAt <= to);
  }

  const userIds = filtered.map((o) => o.userId).filter(Boolean) as number[];
  const users =
    userIds.length > 0
      ? await db.query.usersTable.findMany({ where: (t, { inArray }) => inArray(t.id, userIds) })
      : [];
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  const statusMap: Record<string, string> = {
    pending_payment: "در انتظار پرداخت",
    processing: "در حال پردازش",
    shipped: "ارسال شده",
  };

  const rows = filtered.map((o) => {
    const user = o.userId ? userMap[o.userId] : null;
    return [
      o.orderNumber,
      user?.name || "",
      user?.phone || "",
      statusMap[o.status] || o.status,
      Number(o.total).toLocaleString("fa-IR"),
      o.trackingCode || "",
      new Date(o.createdAt).toLocaleDateString("fa-IR"),
    ];
  });

  const header = ["شماره سفارش", "نام مشتری", "تلفن", "وضعیت", "مبلغ (تومان)", "کد رهگیری", "تاریخ"];
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="orders-${Date.now()}.csv"`);
  return res.send("\uFEFF" + csv);
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const order = await getOrderFull(id);
  if (!order) return res.status(404).json({ error: "Not found" });
  return res.json(order);
});

router.post("/", async (req, res) => {
  const { userId, items } = req.body;
  if (!userId || !items?.length) return res.status(400).json({ error: "userId and items are required" });

  const total = items.reduce((sum: number, i: any) => sum + i.price * i.quantity, 0);

  const [order] = await db
    .insert(ordersTable)
    .values({
      orderNumber: generateOrderNumber(),
      userId: Number(userId),
      status: "pending_payment",
      total: String(total),
    })
    .returning();

  for (const item of items) {
    await db.insert(orderItemsTable).values({
      orderId: order.id,
      variantId: item.variantId ? Number(item.variantId) : null,
      productId: item.productId ? Number(item.productId) : null,
      productName: item.productName || "Product",
      color: item.color || null,
      sizeName: item.sizeName || null,
      quantity: item.quantity,
      price: String(item.price),
    });
  }

  const full = await getOrderFull(order.id);
  return res.status(201).json(full);
});

router.patch("/:id/status", async (req, res) => {
  const id = Number(req.params.id);
  const { status, trackingCode } = req.body;
  if (!status) return res.status(400).json({ error: "status is required" });
  if (status === "shipped" && !trackingCode) {
    return res.status(400).json({ error: "trackingCode is required when shipping" });
  }

  await db
    .update(ordersTable)
    .set({ status, trackingCode: trackingCode || null })
    .where(eq(ordersTable.id, id));

  const order = await getOrderFull(id);
  if (!order) return res.status(404).json({ error: "Not found" });
  return res.json(order);
});

export default router;
