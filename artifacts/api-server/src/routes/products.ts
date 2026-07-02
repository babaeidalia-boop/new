import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, variantsTable, productImagesTable, sizesTable, categoriesTable } from "@workspace/db";
import { eq, ilike, and, lte, sql } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();
const upload = multer({ dest: "uploads/" });

function formatVariant(v: any, sizeName?: string | null, images?: any[]) {
  return {
    id: v.id,
    color: v.color,
    colorHex: v.colorHex,
    sizeId: v.sizeId,
    sizeName: sizeName || null,
    price: v.price ? Number(v.price) : null,
    discountType: v.discountType,
    discountValue: v.discountValue ? Number(v.discountValue) : null,
    stock: v.stock,
    images: (images || []).map((i: any) => i.url),
  };
}

async function getProductFull(id: number) {
  const product = await db.query.productsTable.findFirst({ where: (t, { eq }) => eq(t.id, id) });
  if (!product) return null;

  const variants = await db.query.variantsTable.findMany({ where: (t, { eq }) => eq(t.productId, id) });
  const images = await db.query.productImagesTable.findMany({ where: (t, { eq }) => eq(t.productId, id) });

  const sizeIds = variants.map((v) => v.sizeId).filter(Boolean) as number[];
  const sizes =
    sizeIds.length > 0
      ? await db.query.sizesTable.findMany({ where: (t, { inArray }) => inArray(t.id, sizeIds) })
      : [];
  const sizeMap = Object.fromEntries(sizes.map((s) => [s.id, s.name]));

  let categoryName: string | null = null;
  if (product.categoryId) {
    const cat = await db.query.categoriesTable.findFirst({ where: (t, { eq }) => eq(t.id, product.categoryId!) });
    if (cat) categoryName = cat.name;
  }

  const formattedVariants = variants.map((v) => {
    const variantImages = images.filter((i) => i.color === v.color);
    return formatVariant(v, v.sizeId ? sizeMap[v.sizeId] : null, variantImages);
  });

  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    categoryId: product.categoryId,
    categoryName,
    basePrice: product.basePrice ? Number(product.basePrice) : null,
    isActive: product.isActive,
    variants: formattedVariants,
    images: images.map((i) => ({ id: i.id, url: i.url, color: i.color })),
    totalStock,
    createdAt: product.createdAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 12);
  const search = req.query.search as string | undefined;
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
  const lowStock = req.query.lowStock === "true";

  const conditions: any[] = [];
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (categoryId) conditions.push(eq(productsTable.categoryId, categoryId));

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const allProducts = await db.query.productsTable.findMany({
    where: whereClause as any,
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  const total = allProducts.length;
  const totalPages = Math.ceil(total / limit);
  const paged = allProducts.slice((page - 1) * limit, page * limit);

  const allVariants = paged.length
    ? await db.query.variantsTable.findMany({
        where: (t, { inArray }) => inArray(t.productId, paged.map((p) => p.id)),
      })
    : [];
  const allImages = paged.length
    ? await db.query.productImagesTable.findMany({
        where: (t, { inArray }) => inArray(t.productId, paged.map((p) => p.id)),
      })
    : [];
  const catIds = paged.map((p) => p.categoryId).filter(Boolean) as number[];
  const cats = catIds.length
    ? await db.query.categoriesTable.findMany({ where: (t, { inArray }) => inArray(t.id, catIds) })
    : [];
  const catMap = Object.fromEntries(cats.map((c) => [c.id, c.name]));

  const sizeIds = allVariants.map((v) => v.sizeId).filter(Boolean) as number[];
  const sizes = sizeIds.length
    ? await db.query.sizesTable.findMany({ where: (t, { inArray }) => inArray(t.id, sizeIds) })
    : [];
  const sizeMap = Object.fromEntries(sizes.map((s) => [s.id, s.name]));

  let items = paged.map((product) => {
    const variants = allVariants.filter((v) => v.productId === product.id);
    const images = allImages.filter((i) => i.productId === product.id);
    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
    const formattedVariants = variants.map((v) => {
      const variantImages = images.filter((i) => i.color === v.color);
      return formatVariant(v, v.sizeId ? sizeMap[v.sizeId] : null, variantImages);
    });
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      categoryId: product.categoryId,
      categoryName: product.categoryId ? catMap[product.categoryId] || null : null,
      basePrice: product.basePrice ? Number(product.basePrice) : null,
      isActive: product.isActive,
      variants: formattedVariants,
      images: images.map((i) => ({ id: i.id, url: i.url, color: i.color })),
      totalStock,
      createdAt: product.createdAt.toISOString(),
    };
  });

  if (lowStock) {
    items = items.filter((p) => p.totalStock <= 3);
  }

  return res.json({ items, total, page, limit, totalPages });
});

router.get("/low-stock", async (req, res) => {
  const variants = await db.query.variantsTable.findMany({
    where: (t, { lte }) => lte(t.stock, 3),
    orderBy: (t, { asc }) => [asc(t.stock)],
  });
  const productIds = [...new Set(variants.map((v) => v.productId))];
  const products =
    productIds.length > 0
      ? await db.query.productsTable.findMany({ where: (t, { inArray }) => inArray(t.id, productIds) })
      : [];
  const productMap = Object.fromEntries(products.map((p) => [p.id, p.name]));

  const sizeIds = variants.map((v) => v.sizeId).filter(Boolean) as number[];
  const sizes =
    sizeIds.length > 0
      ? await db.query.sizesTable.findMany({ where: (t, { inArray }) => inArray(t.id, sizeIds) })
      : [];
  const sizeMap = Object.fromEntries(sizes.map((s) => [s.id, s.name]));

  return res.json(
    variants.map((v) => ({
      productId: v.productId,
      productName: productMap[v.productId] || "Unknown",
      variantId: v.id,
      color: v.color,
      sizeName: v.sizeId ? sizeMap[v.sizeId] || null : null,
      stock: v.stock,
    }))
  );
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const product = await getProductFull(id);
  if (!product) return res.status(404).json({ error: "Not found" });
  return res.json(product);
});

router.post("/", async (req, res) => {
  const { name, slug, description, categoryId, basePrice, isActive } = req.body;
  if (!name || !slug) return res.status(400).json({ error: "name and slug are required" });
  const [product] = await db
    .insert(productsTable)
    .values({
      name,
      slug,
      description: description || null,
      categoryId: categoryId ? Number(categoryId) : null,
      basePrice: basePrice ? String(basePrice) : null,
      isActive: isActive !== false,
    })
    .returning();
  const full = await getProductFull(product.id);
  return res.status(201).json(full);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const updates: any = {};
  const { name, slug, description, categoryId, basePrice, isActive } = req.body;
  if (name !== undefined) updates.name = name;
  if (slug !== undefined) updates.slug = slug;
  if (description !== undefined) updates.description = description;
  if (categoryId !== undefined) updates.categoryId = categoryId ? Number(categoryId) : null;
  if (basePrice !== undefined) updates.basePrice = basePrice ? String(basePrice) : null;
  if (isActive !== undefined) updates.isActive = isActive;

  await db.update(productsTable).set(updates).where(eq(productsTable.id, id));
  const full = await getProductFull(id);
  if (!full) return res.status(404).json({ error: "Not found" });
  return res.json(full);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(variantsTable).where(eq(variantsTable.productId, id));
  await db.delete(productImagesTable).where(eq(productImagesTable.productId, id));
  await db.delete(productsTable).where(eq(productsTable.id, id));
  return res.status(204).send();
});

router.post("/:id/variants", async (req, res) => {
  const productId = Number(req.params.id);
  const { color, colorHex, sizeId, price, discountType, discountValue, stock } = req.body;
  if (!color) return res.status(400).json({ error: "color is required" });
  const [variant] = await db
    .insert(variantsTable)
    .values({
      productId,
      color,
      colorHex: colorHex || null,
      sizeId: sizeId ? Number(sizeId) : null,
      price: price ? String(price) : null,
      discountType: discountType || null,
      discountValue: discountValue ? String(discountValue) : null,
      stock: stock || 0,
    })
    .returning();

  let sizeName: string | null = null;
  if (variant.sizeId) {
    const size = await db.query.sizesTable.findFirst({ where: (t, { eq }) => eq(t.id, variant.sizeId!) });
    if (size) sizeName = size.name;
  }
  return res.status(201).json(formatVariant(variant, sizeName, []));
});

router.patch("/:id/variants/:variantId", async (req, res) => {
  const variantId = Number(req.params.variantId);
  const updates: any = {};
  const { color, colorHex, sizeId, price, discountType, discountValue, stock } = req.body;
  if (color !== undefined) updates.color = color;
  if (colorHex !== undefined) updates.colorHex = colorHex;
  if (sizeId !== undefined) updates.sizeId = sizeId ? Number(sizeId) : null;
  if (price !== undefined) updates.price = price ? String(price) : null;
  if (discountType !== undefined) updates.discountType = discountType;
  if (discountValue !== undefined) updates.discountValue = discountValue ? String(discountValue) : null;
  if (stock !== undefined) updates.stock = stock;

  const [variant] = await db.update(variantsTable).set(updates).where(eq(variantsTable.id, variantId)).returning();
  if (!variant) return res.status(404).json({ error: "Not found" });

  let sizeName: string | null = null;
  if (variant.sizeId) {
    const size = await db.query.sizesTable.findFirst({ where: (t, { eq }) => eq(t.id, variant.sizeId!) });
    if (size) sizeName = size.name;
  }
  return res.json(formatVariant(variant, sizeName, []));
});

router.delete("/:id/variants/:variantId", async (req, res) => {
  const variantId = Number(req.params.variantId);
  await db.delete(variantsTable).where(eq(variantsTable.id, variantId));
  return res.status(204).send();
});

router.post("/:id/images", upload.single("file"), async (req, res) => {
  const productId = Number(req.params.id);
  const color = req.body.color || "default";
  const file = req.file;
  if (!file) return res.status(400).json({ error: "file is required" });

  const ext = path.extname(file.originalname);
  const newName = `${file.filename}${ext}`;
  const newPath = path.join("uploads", newName);
  fs.renameSync(file.path, newPath);

  const url = `/api/uploads/${newName}`;
  const [image] = await db
    .insert(productImagesTable)
    .values({ productId, color, url })
    .returning();

  return res.status(201).json({ id: image.id, url: image.url, color: image.color });
});

export default router;
