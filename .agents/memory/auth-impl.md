---
name: Auth implementation
description: How auth is built in Boutique88 — hashing, sessions, roles
---

- Password hashing: Node.js built-in `crypto.scrypt` (no bcrypt dependency). Format: `hash:salt` stored in `passwordHash` column.
- Sessions: `express-session` with `SESSION_SECRET` env var. Session type extended in `express-session.d.ts` to include `userId`.
- Roles: `super_admin` (full access), `order_admin` (products/orders/low-stock only), `customer` (store only).
- Seed script: `pnpm --filter @workspace/scripts run seed-admins` — creates three demo users.
- Demo credentials: 09000000001/Admin123 (super_admin), 09000000002/Admin456 (order_admin), 09000000003/Customer789 (customer).

**Why:** bcrypt is a compiled native module that can cause install issues in NixOS/Replit. scrypt is a built-in Node.js crypto function.

**How to apply:** Use `crypto.scrypt` for any new password hashing. Session userId is a number matching `users.id`.
