# SurplusLink – MongoDB Backup & Data Recovery Guide

## 1. MongoDB Atlas Automated Backups (Production)
1. Enable **Cloud Backups** (Continuous or Daily Snapshots) in your MongoDB Atlas M10+ cluster settings.
2. Retain at least **7 daily snapshots** and **4 weekly snapshots** in a separate region from your primary cluster.
3. Never run `dropDatabase()` or destructive collection drops in production code or startup scripts.

## 2. Manual Logical Backups (`mongodump`)
Run a point-in-time logical export before any major schema or data migration:

```bash
mongodump --uri="$MONGO_URI" --out="./backups/$(date +%Y-%m-%d)"
```

## 3. Data Recovery (`mongorestore`)
To restore a backup into a staging or recovery database without overwriting live collections blindly:

```bash
mongorestore --uri="$MONGO_URI" --nsFrom="SurplusLink.*" --nsTo="SurplusLink_Recovery.*" "./backups/YYYY-MM-DD/SurplusLink"
```

Verify document counts in `users`, `resources`, `requests`, `reports`, `notifications`, and `audit_logs` before switching `MONGO_URI`.

## 4. Backward-Compatible Schema Policy
- Existing `resource.quantity` is preserved and kept synchronized with `availableQuantity`.
- Legacy documents without `availableQuantity` or `totalQuantity` are initialized lazily in `ensureInventoryFieldsOnResource` without requiring a destructive migration.
