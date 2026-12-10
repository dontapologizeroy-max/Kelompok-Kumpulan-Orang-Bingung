# Billing Backend

GraphQL API for the billing schema shown in the ERD, built with Node.js,
Express, Apollo Server, Sequelize, and MySQL 8.

## Setup

1. Install dependencies with `npm install`.
2. Create the database and tables from the backend directory:

   ```sh
   mysql -u root -p < database/schema.sql
   ```

   The script creates the `xdy_billing` database and seeds the built-in staff
   roles. It is intended for a fresh database; back up existing data before
   replacing an older schema.
3. Copy `.env.example` to `.env`. Set the MySQL credentials and a strong,
   private `JWT_SECRET`.
4. Create the first administrator by setting `ADMIN_USERNAME`,
   `ADMIN_PASSWORD`, and `ADMIN_FULL_NAME`, then run:

   ```sh
   npm run create-admin
   ```
5. Start the API with `npm run dev`. The endpoint is
   `http://localhost:4000/graphql`.

The backend does not run schema synchronization on startup. Apply reviewed SQL
changes explicitly before starting the API.

## API workflow

1. An administrator creates computer types, computers, staff accounts, and
   billing packages.
2. Staff sign in with `loginStaff` and send the returned bearer token in the
   `Authorization` header.
3. An operator registers or selects a customer and starts a session on an
   available computer. The API snapshots the package/tariff and marks the
   computer as in use.
4. `stopSession` closes the session, calculates the charge, marks the computer
   available, and creates a pending invoice transaction. Package sessions use
   the snapshotted package price; sessions without a package use the hourly
   snapshotted rate, rounded to the nearest cent.
5. `createPayment` records full or partial payment. When the invoice is fully
   paid its status changes to `LUNAS`.
6. Relevant changes are written to `activity_logs`; authorized staff can read
   the audit log and transaction records through GraphQL queries.

Status and payment-method fields are stored as `VARCHAR`, validated in the
backend, and are not database enum columns.

Run the backend tests with `npm test`.
