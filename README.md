# Railway Booking Platform

A full-stack railway ticket reservation platform inspired by IRCTC, built using **Next.js, NestJS, TypeScript, PostgreSQL, Prisma ORM, and Stripe**.

The platform allows passengers to register, authenticate, search trains, check availability, reserve tickets, make online payments, manage bookings, and view train running status. Administrators can manage train information through an admin interface.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [Application URLs](#application-urls)
- [Authentication](#authentication)
- [Train Search and Booking](#train-search-and-booking)
- [Payment Integration](#payment-integration)
- [Booking Management](#booking-management)
- [Admin Functionality](#admin-functionality)
- [Train Tracking](#train-tracking)
- [API Overview](#api-overview)
- [Security Considerations](#security-considerations)
- [Current Limitations](#current-limitations)
- [Future Improvements](#future-improvements)
- [Contributing](#contributing)
- [License](#license)

---

## Project Overview

Railway Booking Platform is a full-stack web application designed to demonstrate how a modern railway reservation system can be developed using a modular frontend and backend architecture.

The application follows a client-server architecture:

- **Frontend:** Next.js application responsible for the user interface and passenger experience.
- **Backend:** NestJS REST API responsible for authentication, business logic, train search, booking management, and payments.
- **Database:** PostgreSQL for persistent relational data.
- **ORM:** Prisma for database access and schema management.
- **Payment Gateway:** Stripe test mode for payment processing.
- **Authentication:** JWT-based authentication with password hashing and OTP workflows.
- **Infrastructure:** Docker Compose configuration for supporting services.

The project is structured to support future improvements such as real-time train tracking, seat allocation, notifications, and deployment.

---

## Features

### 1. User Registration and Authentication

- User registration with mandatory email address and mobile number.
- Password-based login.
- Login using email or mobile number.
- OTP-based login workflow.
- Email OTP support through Resend configuration.
- Password reset using OTP verification.
- Secure password hashing using Argon2.
- JWT access-token authentication.
- Refresh-token cookie support.
- Protected application routes.

### 2. Train Search

- Search trains using source and destination stations.
- Select journey date.
- View available trains.
- Display train numbers and names.
- View available travel classes.
- Check class availability before proceeding with booking.
- Filter trains based on operating days.

### 3. Ticket Booking

- Passenger information entry.
- Support for multiple passengers, up to six in the current booking flow.
- Passenger name, age, and gender details.
- Inventory reservation before payment.
- Temporary booking holds.
- Booking reference / PNR generation.
- Pending payment management.
- Automatic expiration of unpaid booking holds.

### 4. Online Payments

- Stripe payment integration.
- Stripe Payment Element checkout.
- Test-mode payment processing.
- Payment confirmation through webhook handling.
- Booking confirmation after successful payment.
- Payment failure handling.
- Refund workflow for eligible cancelled paid bookings.

### 5. Booking Management

- View existing bookings.
- View booking details.
- View booking status.
- Resume pending payments.
- Cancel eligible bookings.
- Request refunds through the configured Stripe workflow.
- Access ticket information through the PNR.
- Print or save tickets using the browser's print functionality.

### 6. Admin Dashboard

- Admin-protected interface.
- Add new trains.
- Configure train number and train name.
- Configure source and destination stations.
- Configure departure and arrival times.
- Configure available travel classes.
- Configure operating days.
- Activate or deactivate trains.

### 7. Train Tracking

- Dedicated train tracking page.
- Search using train number and journey date.
- Backend tracking-provider adapter.
- Separate integration layer for connecting an external train-status provider.

A compatible live train-status API and its credentials must be configured for actual live running information.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | NestJS, Node.js, TypeScript |
| API | REST API |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, Argon2 |
| Payments | Stripe |
| Email OTP | Resend |
| Cache / Infrastructure | Redis, Docker Compose |
| Package Management | npm |

---

## Architecture

```text
                    Passenger / Admin
                           |
                           v
                  Next.js Frontend
                   React + TypeScript
                           |
                           | HTTP / REST API
                           v
                    NestJS Backend
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
      Auth Module      Train Module     Booking Module
          |                |                |
          v                v                v
      JWT / OTP        Train Search     Inventory Holds
          |                |                |
          +----------------+----------------+
                           |
                           v
                      Prisma ORM
                           |
                           v
                      PostgreSQL
                           |
             +-------------+-------------+
             |                           |
             v                           v
         Stripe API               Email Provider
         Payments                 Resend
```

---

## Project Structure

```text
railway-booking-platform/
│
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   │
│   │   └── src/
│   │       ├── auth/
│   │       ├── bookings/
│   │       ├── payments/
│   │       ├── trains/
│   │       ├── tracking/
│   │       ├── users/
│   │       ├── admin/
│   │       └── main.ts
│   │
│   └── web/
│       ├── app/
│       │   ├── admin/
│       │   ├── account/
│       │   ├── booking/
│       │   ├── payment/
│       │   ├── ticket/
│       │   ├── tracking/
│       │   └── ...
│       │
│       ├── components/
│       └── ...
│
├── docker-compose.yml
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
└── README.md
```

*The structure above describes the main application areas; individual files may differ as the project evolves.*

---

## Prerequisites

Install the following before starting:

- Node.js (LTS version recommended).
- npm.
- Git.
- Docker Desktop.
- PostgreSQL, or PostgreSQL through Docker.
- Stripe account for test payments.
- Resend account for email OTP delivery (optional during local development).

Check your installations:

```bash
node --version
npm --version
git --version
docker --version
```

---

## Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/railway-booking-platform.git

cd railway-booking-platform
```

### Step 2: Configure Environment Variables

Copy the example environment file:

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS**

```bash
cp .env.example .env
```

Open `.env` and configure the required values.

### Step 3: Start Supporting Services

```bash
docker compose up -d
```

Check running containers:

```bash
docker ps
```

### Step 4: Install Dependencies

From the project root:

```bash
npm install
```

### Step 5: Generate Prisma Client

```bash
npm run db:generate
```

### Step 6: Run Database Migrations

```bash
npm run db:migrate -w @railway/api
```

### Step 7: Seed the Database

```bash
npm run db:seed -w @railway/api
```

The seed process creates initial station and train data and the configured development administrator account.

### Step 8: Start the Application

```bash
npm run dev
```

The frontend and backend are started using the root development scripts.

---

## Environment Variables

The `.env.example` file contains the environment configuration template.

Typical configuration includes:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | JWT access-token signing secret |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe frontend publishable key |
| `RESEND_API_KEY` | Resend email API key |
| `REDIS_URL` | Redis connection URL |
| `FRONTEND_URL` | Frontend application URL |
| `API_URL` | Backend API URL |
| `EXPOSE_DEV_OTP` | Development OTP exposure setting |
| `ADMIN_EMAIL` | Initial administrator email |
| `ADMIN_PASSWORD` | Initial administrator password |

**Important:** Variable names must match the actual `.env.example` and configuration files in the repository. Use the example file as the authoritative template.

Never commit your real `.env` file to GitHub.

---

## Database Setup

The application uses PostgreSQL with Prisma ORM.

Prisma manages:

- Database schema.
- Data models.
- Relationships.
- Database migrations.
- Database queries.
- Seed data.

Generate Prisma Client:

```bash
npm run db:generate
```

Apply migrations:

```bash
npm run db:migrate -w @railway/api
```

Seed initial data:

```bash
npm run db:seed -w @railway/api
```

The development seed includes initial station and train records.

---

## Running the Application

Start the development environment:

```bash
npm run dev
```

For development, run the frontend and backend in separate terminals if you prefer to manage them independently:

```bash
npm run dev -w @railway/web
```

```bash
npm run dev -w @railway/api
```

Use the scripts defined in the respective workspace `package.json` files if they differ.

---

## Application URLs

| Application | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000/api |
| Admin Dashboard | http://localhost:3000/admin |
| Train Tracking | http://localhost:3000/tracking |
| Passenger Account | http://localhost:3000/account |

---

## Authentication

The application supports multiple authentication workflows.

### Password Authentication

Users can register with:

- Name.
- Email address.
- Mobile number.
- Password.

Passwords are hashed using Argon2 before storage.

### OTP Authentication

The application includes an OTP-based login workflow.

The intended process is:

1. User enters an email address or mobile number.
2. Backend generates an OTP.
3. OTP is delivered through the configured provider.
4. User submits the OTP.
5. Backend verifies the OTP.
6. Authentication tokens are issued after successful verification.

Email OTP delivery can be configured through Resend.

**Mobile OTP:** A real SMS provider must be integrated and configured before production use. A working mobile number field does not itself mean SMS delivery is configured.

### Password Reset

Users can initiate password recovery using the OTP-based reset workflow.

---

## Train Search and Booking

The booking process follows these steps:

1. Select source station.
2. Select destination station.
3. Choose journey date.
4. Search available trains.
5. Select a train.
6. Select a travel class.
7. Enter passenger information.
8. Reserve available inventory.
9. Proceed to payment.
10. Complete payment.
11. Access the booking and ticket details.

Unpaid reservations are temporary and are subject to automatic expiry.

---

## Payment Integration

The application integrates Stripe in test mode.

### Stripe Configuration

Create a Stripe account and obtain your test API keys from the Stripe Dashboard.

Configure:

```env
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
```

### Configure Stripe Webhooks

Install the Stripe CLI and authenticate:

```bash
stripe login
```

Forward webhook events to the local backend:

```bash
stripe listen --forward-to localhost:4000/api/payments/webhook
```

Copy the webhook signing secret returned by the CLI into `.env`:

```env
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

Restart the backend after changing environment variables.

### Test Payment

Use Stripe's standard test card:

| Field | Test Value |
|---|---|
| Card Number | 4242 4242 4242 4242 |
| Expiry | Any future date |
| CVC | Any three digits |
| ZIP / Postal Code | Any valid test value |

Do not use real card details while testing.

---

## Booking Management

The passenger account area provides access to booking information.

Current workflows include:

- View bookings.
- View booking status.
- View PNR information.
- Resume pending payment.
- Cancel eligible bookings.
- Access ticket details.
- Print tickets using the browser print dialog.

The ticket page can be used to print or save a ticket as PDF through the browser.

---

## Admin Functionality

The administrator interface is available at:

```text
http://localhost:3000/admin
```

The admin functionality includes train creation and train activation/deactivation.

Train information can include:

- Train number.
- Train name.
- Source station.
- Destination station.
- Departure time.
- Arrival time.
- Operating days.
- Travel classes.

Admin APIs must be accessed using an authenticated administrator account.

Do not expose administrator credentials in source code or public documentation.

---

## Train Tracking

The tracking interface is available at:

```text
http://localhost:3000/tracking
```

Users can search using a train number and journey date.

The backend uses a separate tracking-provider adapter so an external provider can be integrated without tightly coupling the rest of the application to that provider.

**Live running status requires a configured and supported external data provider.** The presence of the tracking interface does not guarantee live railway data.

---

## API Overview

The backend exposes REST API modules for the main application workflows.

| Module | Responsibility |
|---|---|
| Authentication | Registration, login, OTP and password reset |
| Users | Passenger account information |
| Trains | Train search and train information |
| Bookings | Reservations and booking management |
| Payments | Stripe payment processing and webhooks |
| Tracking | Train running status integration |
| Admin | Administrative train management |

The API base URL is:

```text
http://localhost:4000/api
```

For exact endpoint paths, request bodies, response formats, and authorization requirements, refer to the route controllers and DTOs in `apps/api/src`.

---

## Security Considerations

Security measures and considerations include:

- Password hashing using Argon2.
- JWT-based authentication.
- Protected API routes.
- Role-based administrator access.
- Environment-based secrets.
- Stripe webhook signature verification.
- Server-side validation of booking inputs.
- Temporary inventory reservations.

Before production deployment, additional security work is required:

- Add rate limiting to all authentication and OTP endpoints.
- Enforce OTP expiration, one-time use, and attempt limits.
- Add SMS provider verification and delivery monitoring.
- Harden refresh-token rotation and revocation.
- Review payment webhook idempotency.
- Protect against concurrent inventory reservations.
- Validate authorization on every booking operation.
- Configure secure cookies, HTTPS, CORS, and security headers.
- Add audit logging and monitoring.
- Review refund and cancellation policies.

---

## Current Limitations

This project is a development and portfolio implementation, not an official railway booking service.

Known limitations:

1. SMS OTP delivery requires a configured SMS provider.
2. Live train tracking requires a compatible external provider.
3. Physical coach and seat allocation is not equivalent to a real railway reservation system.
4. Ticket printing uses browser print-to-PDF functionality rather than a dedicated server-side PDF generation service.
5. Stripe integration is intended for test mode.
6. Production-grade payment idempotency, concurrency handling, and refund policies need further hardening.
7. The complete application has not yet been independently verified through end-to-end testing.

The application is not affiliated with Indian Railways or IRCTC.

---

## Future Improvements

Potential improvements include:

- Real SMS OTP integration.
- Google OAuth authentication.
- Real-time train running status.
- Coach and seat selection.
- RAC and waitlist management.
- Dynamic fare calculation.
- Fare breakdown and tax calculation.
- Email and SMS booking notifications.
- QR-code-based ticket verification.
- Server-generated PDF tickets.
- Admin analytics dashboard.
- Passenger booking history and reports.
- Refund tracking and reconciliation.
- Automated integration and end-to-end tests.
- CI/CD deployment pipeline.
- Production deployment with monitoring.

---

## Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your changes.
5. Submit a pull request.

Example:

```bash
git checkout -b feature/your-feature-name
git add .
git commit -m "Add: your feature description"
git push origin feature/your-feature-name
```

---

## License

This project is intended for educational and portfolio purposes.

Add a specific open-source license, such as MIT, only after creating the corresponding `LICENSE` file in the repository.

---

## Author

**Yash Suresh Sawant**

GitHub: [YashSawant1](https://github.com/YashSawant1)

---

*Built as a full-stack software engineering project to explore modern web development, backend architecture, relational database design, authentication, payment integration, and railway reservation workflows.*