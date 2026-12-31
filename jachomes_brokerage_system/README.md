# JAC Homes Brokerage System

The brokerage workspace handles buyer and seller leads, property reservations, and accounting. Visitors can submit buyer or seller leads without an account. New leads wait for Administrator (broker) review, and Sales Agents handle leads assigned to them. Accounting Officers have an accounting dashboard, contract payment schedules for buyer receivables, and a separate Accounts Payable ledger.

## Run the web app

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the public site. Staff sign-in is at `/login`, and the brokerage overview is at `/overview`. New leads are at `/inquiries`, reservations are at `/reservations`, and contract payment schedules are at `/monthly-pay`. Accounting Officers also have `/dashboard` and `/accounts-payable`. Seller leads, broker approvals, and listing partnerships are in the Inquiries sidebar dropdown.

## Run the PHP API with standalone PHP

The Axios functions in `api_func_js/` call the PHP files using the POS_AR_SYSTEM `operation` and `json` request format. Sign-in functions are in `login.ts`, inquiry and reservation functions are in `inquiry.ts`, Accounts Payable functions are in `payables.ts`, public property functions are in `properties.ts`, and shared request handling is in `common.ts`. `legacy-api-exports.ts` preserves exports for older imports. `api/database-health.php` provides a GET `checkConnection` operation for checking PostgreSQL connectivity.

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
psql -h localhost -p 5432 -U postgres -d jac_homes_realty -f 'D:\PROJECTS\CAPSTONE\JAC-HOMES BROKERAGE SYSTEM\jachomes_brokerage_system\api\migrations\20261230_seller_property_offers.sql'
psql -h localhost -p 5432 -U postgres -d jac_homes_realty -f 'D:\PROJECTS\CAPSTONE\JAC-HOMES BROKERAGE SYSTEM\jachomes_brokerage_system\api\migrations\20261230_z_reservation_payment_schedule.sql'
psql -h localhost -p 5432 -U postgres -d jac_homes_realty -f 'D:\PROJECTS\CAPSTONE\JAC-HOMES BROKERAGE SYSTEM\jachomes_brokerage_system\api\migrations\20261231_contract_installments_and_accounts_payable.sql'
```

Public inquiries store `None` as the creator in the staff list. Staff-created inquiries record the signed-in staff name; sales agents can add individual seller leads, while developer seller leads remain broker-managed. Staff reservations create a `property_reservation` row and set the property's status to reserved. Brokers can record reservations across eligible inventory; sales agents can reserve developer or individual properties assigned to them. Sales agents can request to co-list approved individual seller leads; the assigned listing agent must approve each request before the co-agent can see the seller's contact information.

Reservations can store a Contract to Sell or Contract of Sale, negotiated contract price, installment amount, installment count, frequency (weekly, every two weeks, twice monthly, or monthly), and first due date. Twice-monthly schedules use the first due date's day of the month and a separately entered second due day. The API creates a dated installment for each contract payment. Accounting Officers can record full or partial receipts, dates, and receipt references under Payment Schedules. Accounts Payable separately records amounts JAC Homes owes to sellers, developers, agents, and vendors, including partial payouts and voucher references. Overdue state is calculated from the due date.
