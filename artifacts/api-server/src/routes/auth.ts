import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const router = Router();

function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(password, salt, 64, (err, key) => {
      if (err) reject(err);
      else resolve(`${salt}:${key.toString("hex")}`);
    });
  });
}

function verifyPassword(password: string, hash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const [salt, key] = hash.split(":");
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(crypto.timingSafeEqual(Buffer.from(key, "hex"), derivedKey));
    });
  });
}

router.post("/login", async (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ error: "شماره تلفن و رمز عبور الزامی هستند" });
  }

  const user = await db.query.usersTable.findFirst({
    where: (t, { eq }) => eq(t.phone, phone),
  });

  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: "اطلاعات ورود نادرست است" });
  }

  if (!user.isActive) {
    return res.status(403).json({ error: "حساب کاربری غیرفعال است" });
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "اطلاعات ورود نادرست است" });
  }

  req.session.userId = user.id;
  req.session.userRole = user.role;

  return res.json({
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role,
  });
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

router.get("/me", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "احراز هویت نشده" });
  }

  const user = await db.query.usersTable.findFirst({
    where: (t, { eq }) => eq(t.id, req.session.userId!),
  });

  if (!user) {
    return res.status(401).json({ error: "کاربر یافت نشد" });
  }

  return res.json({
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role,
  });
});

export { hashPassword };
export default router;
