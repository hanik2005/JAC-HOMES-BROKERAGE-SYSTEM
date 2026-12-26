# JAC Homes Brokerage System

The first capstone workflow manages buyer inquiries. Visitors can browse properties and send an inquiry without an account. Signed-in staff can review inquiries, assign a sales agent, and move each inquiry through new, contacted, viewing requested, viewing scheduled, and closed.

## Run the web app

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the public site. Staff sign-in is at `/login`, and the inquiry overview is at `/overview`. Separate inquiry pages are available at `/inquiries`, `/followup`, and `/viewings`.

## Run the PHP API in XAMPP

The Axios functions in `api_func_js/` call the PHP files using the POS_AR_SYSTEM `operation` and `json` request format. Sign-in functions are in `login.js`, inquiry functions are in `inquiry.js`, public property functions are in `properties.js`, and shared request handling is in `common.js`. `example.js` keeps compatibility exports for older imports. Copy the project's `api` folder into:

```text
D:\XAAMP\htdocs\jachomes_brokerage_system\api
```

Start Apache in the XAMPP Control Panel. The default API address is:

```text
http://localhost/jachomes_brokerage_system/api
```

If Apache uses a different port, create `.env.local` in this project and set the origin, for example:

```env
NEXT_PUBLIC_API_ORIGIN=http://localhost:8080
```

Restart `npm run dev` after changing `.env.local`.

## PostgreSQL connection

The supplied `jac_homes_updated.sql` is a PostgreSQL custom-format backup. Restore it with PostgreSQL's `pg_restore` tool. The archive identifies its database as `jac_homes_realty` and contains the tables used by this inquiry workflow: `property`, `buyer`, `client_inquiry`, `agent`, `user_account`, and `role`.

Enable `pdo_pgsql` in XAMPP PHP. `api/connection-pdo.php` uses these defaults:

- Host: `localhost`
- Port: `5432`
- Database: `jac_homes_realty`
- User: `postgres`
- Password: empty

Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASS` in the Apache process environment or edit the values at the top of `api/connection-pdo.php` to match the local PostgreSQL account. The database connection uses the PostgreSQL PDO driver.

Create or activate a staff account in `user_account` before signing in at `/login`. The password field must contain a PHP `password_hash()` value. Approved, available property records are loaded from the database; when none exist, the public page shows the planned-design preview listings.
