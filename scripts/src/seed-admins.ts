import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(password, salt, 64, (err, key) => {
      if (err) reject(err);
      else resolve(`${salt}:${key.toString("hex")}`);
    });
  });
}

async function seed() {
  console.log("Seeding admin users...");

  const admins = [
    { name: "سوپر ادمین", phone: "09000000001", password: "Admin123", role: "super_admin" },
    { name: "مدیر سفارش", phone: "09000000002", password: "Admin456", role: "order_admin" },
    { name: "مشتری نمونه", phone: "09000000003", password: "Customer789", role: "customer" },
  ];

  for (const admin of admins) {
    const existing = await db.query.usersTable.findFirst({ where: (t) => eq(t.phone, admin.phone) });
    if (existing) {
      console.log(`  → ${admin.name} (${admin.phone}) already exists, updating password...`);
      const hash = await hashPassword(admin.password);
      await db.update(usersTable).set({ passwordHash: hash, role: admin.role }).where(eq(usersTable.phone, admin.phone));
    } else {
      console.log(`  → Creating ${admin.name} (${admin.phone})...`);
      const hash = await hashPassword(admin.password);
      await db.insert(usersTable).values({
        name: admin.name,
        phone: admin.phone,
        passwordHash: hash,
        role: admin.role,
        isActive: true,
      });
    }
  }

  console.log("\n✅ Seed complete!");
  console.log("  سوپر ادمین: 09000000001 / Admin123");
  console.log("  مدیر سفارش: 09000000002 / Admin456");
  console.log("  مشتری:      09000000003 / Customer789");
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });
