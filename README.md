# ot-tracker

Local single-user tool for logging overtime sessions and exporting them as the
bank's overtime request form (`Overuur staat / Summary of overtime`).

## Stack
Next.js 15 (App Router) · TypeScript · Tailwind + shadcn/ui · SQLite (better-sqlite3)
· Drizzle ORM · Zod · exceljs · date-fns · pnpm.

## Setup

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000. The database starts empty — add entries from the UI.

### Optional env

```
OT_USER_NAME=Marc Codrington   # name written into B5 and the "Prepared by" row
OT_DEADLINE_DAY=14             # day of month the OT request is due (1-28)
```

The deadline banner appears 5 days before that date through 2 days after, escalating
from amber to red as the day approaches or passes. Dismissing it stores a flag in
localStorage scoped to that month, so it stays gone until next month.

## Where things live

- `./data/ot.db` — SQLite database (gitignored).
- `./out/` — `pnpm export:test` writes generated workbooks here.
- `./db/migrations/` — Drizzle-generated SQL migrations (checked in).

There is no external Excel template — the export is generated from scratch in
`lib/export.ts` matching the bank's "Overuur staat" form layout.

## Scripts

| script              | does                                                                   |
| ------------------- | ---------------------------------------------------------------------- |
| `pnpm dev`          | Next dev server (http://localhost:3000)                                |
| `pnpm build`        | Production build                                                       |
| `pnpm db:generate`  | Generate a new migration from `db/schema.ts` (run after schema edits)  |
| `pnpm db:migrate`   | Apply pending migrations to `./data/ot.db`                             |
| `pnpm export:test`  | Run an export for `2026-05` to `./out/OT_Request_2026-05.xlsx`         |
| `pnpm export:test 2026-04` | Export a specific month                                         |

## API — manual curl examples

```bash
# list all entries (sorted by date desc)
curl http://localhost:3000/api/entries

# add an entry
curl -X POST http://localhost:3000/api/entries \
  -H 'content-type: application/json' \
  -d '{
        "date":"2026-05-16",
        "startTime":"09:00",
        "endTime":"13:30",
        "description":"Workflow (final touch-ups)",
        "projectTag":"Workflow"
      }'

# update an entry
curl -X PATCH http://localhost:3000/api/entries/1 \
  -H 'content-type: application/json' \
  -d '{"endTime":"15:00"}'

# delete an entry
curl -X DELETE http://localhost:3000/api/entries/1

# export a month → writes the xlsx body to a file
curl -X POST http://localhost:3000/api/export \
  -H 'content-type: application/json' \
  -d '{"month":"2026-05"}' \
  -o OT_Request_2026-05.xlsx
```

## Data model — `ot_entries`

| column          | type    | notes                                              |
| --------------- | ------- | -------------------------------------------------- |
| `id`            | int PK  | autoincrement                                      |
| `date`          | text    | ISO `yyyy-MM-dd`                                   |
| `start_time`    | text    | `HH:mm` (24h)                                      |
| `end_time`      | text    | `HH:mm` (24h)                                      |
| `hours_minutes` | int     | total duration in minutes (derived on save)        |
| `description`   | text    | free text                                          |
| `project_tag`   | text?   | optional, nullable                                 |
| `created_at`    | int     | unix ms                                            |
| `updated_at`    | int     | unix ms                                            |

## Export layout

| cell / range  | content                                                                          |
| ------------- | -------------------------------------------------------------------------------- |
| A1:D2 (merged)| `Overuur staat  / Summary of overtime ` (bold, centered, size 14)                |
| A3:D4 (merged)| `DATUM: <export date>` formatted `d MMMM yyyy`                                   |
| A5            | `Naam / Name:` (bold)                                                            |
| B5:D5 (merged)| `OT_USER_NAME` env var (default `Marc Codrington`)                               |
| Row 6         | column headers, bold, centered, light-grey fill                                  |
| Rows 7..7+N-1 | one row per entry: real Excel date · `9:00AM - 02:00PM` · duration as `[h]:mm` · description |
| Row 7+N       | blank spacer                                                                      |
| Row 8+N       | `Totaal / Total ` · `=SUM(C7:C{7+N-1})` formatted `[h]:mm` (bold)                 |
| Row 9+N       | `Opgemaakt door:` · `<name>` · · `Gecontroleerd door: /`                         |
| Row 10+N      | `Prepared by:` · · · `Checked by:`                                               |

Total/signature block shifts based on entry count — any number of entries works.

## Notes / what was skipped

- No auth (single-user local tool).
- No deploy / docker.
- Drizzle only — no Prisma.
