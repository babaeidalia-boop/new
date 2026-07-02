---
name: Port management in Replit NixOS
description: How to kill processes occupying ports when fuser -k fails
---

`fuser -k <port>/tcp` and `lsof` are unreliable in this environment. The correct method:

1. Get inode from `/proc/net/tcp`: `grep -E "1F90" /proc/net/tcp | awk '{print $10}'` (1F90 = port 8080 hex)
2. Find PID: iterate `/proc/[0-9]*/fd/*` and check `readlink` for `socket:[<inode>]`
3. `kill -9 <pid>`

**Why:** NixOS sandbox doesn't have lsof/ss. fuser exists but sometimes doesn't actually kill the process.

**How to apply:** When a port is EADDRINUSE and fuser fails, use the /proc/net/tcp inode → PID lookup approach.
