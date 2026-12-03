# Personal Expense Tracker

A personal expense tracking system with two editions sharing the same data model and Philippine Peso (`₱`) workflow:

1. **Java Swing Desktop Edition** (`src/main/java/com/tracker`) — Modern FlatLaf Swing GUI connected to local MySQL (`personal_expense_db`).
2. **GitHub Pages Web Edition** (`docs/`) — Responsive static web app hosted on GitHub Pages with browser `localStorage` persistence, category summary analytics, and CSV / MySQL SQL export.

---

## GitHub Pages Web Edition

- **Live URL (once enabled)**: `https://ivanclarion.github.io/JAVA-PERSONAL_TRACKER/`
- **Source Folder**: [`docs/`](docs/) (`index.html`, `styles.css`, `app.js`, `.nojekyll`)

### Features
- Full CRUD (Add, Update, Delete, Clear) matching the `expenses` schema (`id`, `product_name`, `category`, `cost_price`, `quantity`, `total_cost`, `expense_date`).
- Strict number-only inputs for **Cost Price** (up to 2 decimal places) and **Quantity** (integer stepper `-` / `+`).
- Calendar date picker for **Expense Date** (defaults to today).
- Live `₱` preview of `cost_price * quantity`, category filter dropdown, product search, and KPI category breakdown bar.
- Persistent browser storage (`localStorage`), pre-seeded with the sample rows from `mysqlschema.sql`.
- **Export CSV** and **Export SQL** (generates `INSERT INTO expenses ...` statements compatible with `mysqlschema.sql`, omitting the `GENERATED ALWAYS` `total_cost` column).

### Enable GitHub Pages
1. Push your changes to the `main` branch:
   ```powershell
   git add .
   git commit -m "Add GitHub Pages Web Edition"
   git push -u origin main
   ```
2. Open your repository on GitHub (`https://github.com/IvanClarion/JAVA-PERSONAL_TRACKER`).
3. Go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**.
5. Select branch **`main`** and folder **`/docs`**, then click **Save**.
6. Wait ~1 minute for GitHub Pages to publish your live site at `https://ivanclarion.github.io/JAVA-PERSONAL_TRACKER/`.

---

## Java Swing Desktop Edition (MySQL + FlatLaf)

### Setup
1. Import [`mysqlschema.sql`](mysqlschema.sql) into your local MySQL 8.0+ server to create `personal_expense_db` and the `expenses` table.
2. Update your MySQL `root` password in `src/main/java/com/tracker/DBConnection.java`.
3. Build and launch using the included Maven Wrapper:
   ```powershell
   $env:JAVA_HOME = "C:\Program Files\Java\jdk-27.0.1.0.2"
   .\mvnw.cmd clean compile
   .\mvnw.cmd exec:java
   ```
