# TransitOps scripts

## Demo seed data

Creates **2 organizations** with admins, role users, and related fleet data (vehicles, drivers, trips, maintenance, fuel, expenses).

Completed trips are spread across the **last 12 months** (~2/month with revenue + `completedAt`) so Analytics **Monthly Revenue** looks filled on first seed. Re-running backfills missing months if the chart is still sparse.

### Prerequisites

1. MySQL database `transitops` running
2. Backend up: `cd backend && ./gradlew bootRun` (port **8089**)

### Run

```bash
node scripts/seed.mjs
```

Optional:

```bash
API_BASE=http://localhost:8089 node scripts/seed.mjs
```

### Logins (password: `Password@123`)

| Organization       | Admin email                 | Other roles |
|--------------------|-----------------------------|-------------|
| Gandhinagar Depot  | `admin.depot@transitops.in` | fleet / dispatch / safety / finance `@transitops.in` |
| Ahmedabad Hub      | `admin.hub@transitops.in`   | fleet / dispatch / safety / finance `@transitops.in` |

Examples:

- `fleet.depot@transitops.in` → Fleet Manager  
- `dispatch.depot@transitops.in` → Dispatcher  
- `safety.depot@transitops.in` → Safety Officer  
- `finance.depot@transitops.in` → Financial Analyst  

After login, pick the org from the sidebar dropdown.
