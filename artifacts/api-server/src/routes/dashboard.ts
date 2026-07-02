import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, productsTable, usersTable, orderItemsTable, variantsTable, categoriesTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/summary", async (req, res) => {
  const orders = await db.query.ordersTable.findMany();
  const products = await db.query.productsTable.findMany();
  const users = await db.query.usersTable.findMany();
  const variants = await db.query.variantsTable.findMany();

  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total), 0);
  const totalOrders = orders.length;
  const totalProducts = products.length;
  const totalUsers = users.length;
  const pendingOrders = orders.filter((o) => o.status === "pending_payment").length;
  const lowStockCount = variants.filter((v) => v.stock <= 3).length;

  const now = new Date();
  const thisMonth = orders.filter((o) => o.createdAt.getMonth() === now.getMonth() && o.createdAt.getFullYear() === now.getFullYear());
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = orders.filter((o) => o.createdAt.getMonth() === lastMonth.getMonth() && o.createdAt.getFullYear() === lastMonth.getFullYear());

  const thisRevenue = thisMonth.reduce((s, o) => s + Number(o.total), 0);
  const prevRevenue = prevMonth.reduce((s, o) => s + Number(o.total), 0);
  const revenueGrowth = prevRevenue > 0 ? ((thisRevenue - prevRevenue) / prevRevenue) * 100 : 0;
  const ordersGrowth = prevMonth.length > 0 ? ((thisMonth.length - prevMonth.length) / prevMonth.length) * 100 : 0;

  return res.json({
    totalRevenue,
    totalOrders,
    totalProducts,
    totalUsers,
    pendingOrders,
    lowStockCount,
    revenueGrowth: Math.round(revenueGrowth * 10) / 10,
    ordersGrowth: Math.round(ordersGrowth * 10) / 10,
  });
});

router.get("/sales", async (req, res) => {
  const period = (req.query.period as string) || "monthly";
  const orders = await db.query.ordersTable.findMany({
    orderBy: (t, { asc }) => [asc(t.createdAt)],
  });

  const PERSIAN_MONTHS = ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
  const PERSIAN_DAYS = ["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"];

  const map: Record<string, { revenue: number; orders: number }> = {};

  const now = new Date();

  if (period === "daily") {
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map[key] = { revenue: 0, orders: 0 };
    }
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      if (map[key]) {
        map[key].revenue += Number(o.total);
        map[key].orders += 1;
      }
    }
    return res.json(
      Object.entries(map).map(([label, v]) => ({ label: label.slice(5), ...v }))
    );
  } else if (period === "monthly") {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map[key] = { revenue: 0, orders: 0 };
    }
    for (const o of orders) {
      const key = `${o.createdAt.getFullYear()}-${String(o.createdAt.getMonth() + 1).padStart(2, "0")}`;
      if (map[key]) {
        map[key].revenue += Number(o.total);
        map[key].orders += 1;
      }
    }
    return res.json(
      Object.entries(map).map(([label, v]) => ({
        label: PERSIAN_MONTHS[Number(label.slice(5)) - 1] || label,
        ...v,
      }))
    );
  } else {
    for (let i = 4; i >= 0; i--) {
      const year = now.getFullYear() - i;
      map[String(year)] = { revenue: 0, orders: 0 };
    }
    for (const o of orders) {
      const key = String(o.createdAt.getFullYear());
      if (map[key]) {
        map[key].revenue += Number(o.total);
        map[key].orders += 1;
      }
    }
    return res.json(Object.entries(map).map(([label, v]) => ({ label, ...v })));
  }
});

router.get("/top-products", async (req, res) => {
  const items = await db.query.orderItemsTable.findMany();
  const map: Record<string, { productId: number; productName: string; totalSold: number; totalRevenue: number }> = {};

  for (const item of items) {
    const key = String(item.productId || item.productName);
    if (!map[key]) {
      map[key] = {
        productId: item.productId || 0,
        productName: item.productName,
        totalSold: 0,
        totalRevenue: 0,
      };
    }
    map[key].totalSold += item.quantity;
    map[key].totalRevenue += Number(item.price) * item.quantity;
  }

  const sorted = Object.values(map)
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 10);

  return res.json(sorted);
});

router.get("/category-breakdown", async (req, res) => {
  const products = await db.query.productsTable.findMany();
  const categories = await db.query.categoriesTable.findMany();
  const orderItems = await db.query.orderItemsTable.findMany();

  const productCatMap = Object.fromEntries(products.map((p) => [p.id, p.categoryId]));
  const catNameMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  const catRevenue: Record<string, number> = {};
  let totalRevenue = 0;

  for (const item of orderItems) {
    const catId = item.productId ? productCatMap[item.productId] : null;
    const catName = catId ? catNameMap[catId] || "سایر" : "سایر";
    const revenue = Number(item.price) * item.quantity;
    catRevenue[catName] = (catRevenue[catName] || 0) + revenue;
    totalRevenue += revenue;
  }

  return res.json(
    Object.entries(catRevenue).map(([categoryName, revenue]) => ({
      categoryName,
      revenue,
      percentage: totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 1000) / 10 : 0,
    }))
  );
});

export default router;
