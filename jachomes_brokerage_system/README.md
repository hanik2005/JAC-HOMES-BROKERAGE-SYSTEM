# JAC Homes Brokerage System

The inquiry workflow handles buyer and seller leads. Visitors can submit either kind without an account; broker staff can enter leads too. New leads wait for Administrator (broker) approval. Sales Agents handle the leads assigned to them. Accounting Officer accounts are reserved for voucher work.

## Run the web app

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the public site. Staff sign-in is at `/login`, and the inquiry overview is at `/overview`. Separate inquiry pages are available at `/inquiries`, `/followup`, `/viewings`, and `/approvals` (Administrator only).

## Run the PHP API with standalone PHP

The Axios functions in `api_func_js/` call the PHP files using the POS_AR_SYSTEM `operation` and `json` request format. Sign-in functions are in `login.ts`, inquiry functions are in `inquiry.ts`, public property functions are in `properties.ts`, and shared request handling is in `common.ts`. `legacy-api-exports.ts` preserves exports for older imports. `api/database-health.php` provides a GET `checkConnection` operation for checking PostgreSQL connectivity.

Start the built-in PHP development server from the directory containing `jachomes_brokerage_system`, so the API URL matches `api_func_js/config.ts`:

```powershell
Set-Location 'D:\PROJECTS\CAPSTONE\JAC-HOMES BROKERAGE SYSTEM'
$env:DB_HOST = 'localhost'
$env:DB_PORT = '5432'
$env:DB_NAME = 'jac_homes_realty'
$env:DB_USER = 'postgres'
$env:DB_PASS = 'your-postgres-password'
& 'D:\PHP\php.exe' -S localhost:8000 -t .
```

The API address is:

```text
http://localhost:8000/jachomes_brokerage_system/api
```

Set the origin in `.env.local` in this project:

```env
NEXT_PUBLIC_API_ORIGIN=http://localhost:8000
```

Restart `npm run dev` after changing `.env.local`.

## PostgreSQL connection

The supplied `jac_homes_updated.sql` is a PostgreSQL custom-format backup. Restore it with PostgreSQL's `pg_restore` tool. The archive identifies its database as `jac_homes_realty` and contains the tables used by this inquiry workflow: `property`, `buyer`, `client_inquiry`, `agent`, `user_account`, and `role`.

Enable `pdo_pgsql` in the standalone PHP `php.ini`. `api/connection-pdo.php` uses these defaults:

- Host: `localhost`
- Port: `5432`
- Database: `jac_homes_realty`
- User: `postgres`
- Password: empty

Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASS` in the PHP server process environment or edit the values at the top of `api/connection-pdo.php` to match the local PostgreSQL account. The database connection uses the PostgreSQL PDO driver.

Create or activate a staff account in `user_account` before signing in at `/login`. The password field must contain a PHP `password_hash()` value. Approved, available property records are loaded from the database; when none exist, the public page shows the planned-design preview listings.

Before using seller inquiries, broker review, and listing co-operation, apply these migrations to the restored database in order:

```powershell
psql -h localhost -p 5432 -U postgres -d jac_homes_realty -f 'D:\PROJECTS\CAPSTONE\JAC-HOMES BROKERAGE SYSTEM\jachomes_brokerage_system\api\migrations\20261228_inquiry_approval_and_sellers.sql'
psql -h localhost -p 5432 -U postgres -d jac_homes_realty -f 'D:\PROJECTS\CAPSTONE\JAC-HOMES BROKERAGE SYSTEM\jachomes_brokerage_system\api\migrations\20261229_listing_collaboration.sql'
```

Public inquiries store `None` as the creator in the staff list. Staff-created inquiries record the signed-in staff name; sales agents can add individual seller leads, while developer seller leads remain broker-managed. Staff reservations create a `property_reservation` row and set the property's status to reserved. Brokers can record reservations across eligible inventory; sales agents can reserve developer or individual properties assigned to them. Sales agents can request to co-list approved individual seller leads; the assigned listing agent must approve each request before the co-agent can see the seller's contact information.
