# Mart POS Project Guide

## Overview

Mart POS is a full-stack mini-market point-of-sale application. It provides authentication, an admin/cashier dashboard, product and category management, sales workflows, supplier records, purchases, reports, and user management.

The repository has two applications:

- `frontend/`: React single-page application built with Vite.
- `backend/`: Express REST API backed by MongoDB through Mongoose.

## Technology Stack

### Frontend

- React 19
- React Router 7
- Axios
- Tailwind CSS 4
- DaisyUI 5
- Vite 8
- ESLint

### Backend

- Node.js
- Express 5
- MongoDB
- Mongoose 9
- JSON Web Tokens
- bcryptjs
- Multer
- Nodemon

## Project Structure

```text
teach-project/
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── components/
│       │   └── Layout/
│       ├── context/
│       ├── pages/
│       │   ├── auth/
│       │   ├── categories/
│       │   ├── dashboard/
│       │   ├── products/
│       │   ├── sales/
│       │   └── suppliers/
│       └── utils/
└── backend/
    ├── controller/
    ├── middleware/
    ├── model/
    ├── public/uploads/
    └── routes/
```

## Application Architecture

### Frontend

`frontend/src/App.jsx` defines the application routes.

- Public routes:
  - `/signin`
  - `/signup`
- Protected routes:
  - `/`
  - `/categories`
  - `/products`
  - `/sales`
  - `/sales/new`
  - `/sales/:id`
- Admin-only routes:
  - `/inventory`
  - `/users`
  - `/suppliers`
  - `/purchases`
  - `/purchases/new`
  - `/reports`

Authentication state is managed by `frontend/src/context/AuthContext.jsx`. It restores the current user from the JWT stored in `localStorage`, and exposes sign-in, sign-up, sign-out, and GitHub-token helpers.

The shared Axios instance in `frontend/src/api/axios.js` sends the saved bearer token with every backend request.

The `AdminLayout` combines:

- a responsive sidebar,
- a navigation bar,
- and a React Router `<Outlet />` for page content.

Admin-only navigation is controlled by the authenticated user's role.
The admin Users page can create accounts and update user profiles and roles.

### Backend

`backend/index.js` creates the Express application, connects to MongoDB, configures CORS and JSON parsing, and registers API routes under `/api`.

Main backend domains include:

- authentication and users,
- categories,
- customers,
- suppliers,
- products,
- counters,
- sales,
- purchases,
- reports,
- image uploads.

Static uploaded files are served from `/public`.

## API Routes

| Area | Base route |
|---|---|
| Authentication | `/api/auth` |
| Users | `/api/users` |
| Categories | `/api/categories` |
| Customers | `/api/customers` |
| Suppliers | `/api/suppliers` |
| Products | `/api/products` |
| Counters | `/api/counters` |
| Sales | `/api/sales` |
| Purchases | `/api/purchases` |
| Reports | `/api/reports` |
| Uploads | `/api/uploads` |

The frontend sends requests to these routes through `VITE_API_URL`. For local development, this is normally `http://localhost:3000/api`.

## Supplier Module

The supplier feature is implemented in:

- `frontend/src/pages/suppliers/SupplierIndex.jsx`
- `backend/routes/supplierRoute.js`
- `backend/controller/supplierController.js`
- `backend/model/Supplier.js`

The supplier page supports:

- loading supplier records,
- searching by business name, contact person, phone, or address,
- creating suppliers,
- editing suppliers,
- deleting suppliers with confirmation,
- loading, success, and error feedback.

### Supplier data

| Field | Type | Notes |
|---|---|---|
| `businessName` | String | Required and trimmed |
| `name` | String | Optional contact person |
| `phone` | String | Optional |
| `address` | String | Optional |
| `note` | String | Optional |
| `createdAt` | Date | Added automatically |
| `updatedAt` | Date | Added automatically |

### Supplier endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/suppliers` | List suppliers |
| `POST` | `/api/suppliers` | Create a supplier |
| `PUT` | `/api/suppliers/:id` | Update a supplier |
| `DELETE` | `/api/suppliers/:id` | Delete a supplier |

The frontend route `/suppliers` is restricted to admins. The backend supplier routes do not currently apply `protect` or `requireAdmin`; API authorization middleware should be added if supplier operations must be protected at the server level.

## Environment Configuration

Create `backend/.env` using `backend/.env.example` as a starting point.

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/mart-pos
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d

GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_CALLBACK_URL=http://localhost:3000/api/auth/github/callback
FRONTEND_URL=http://localhost:5173
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

Restart both development servers after changing environment variables.

## Installation

### Backend

```powershell
cd backend
npm install
npm run dev
```

The backend uses `nodemon index.js` and defaults to port `3000`.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Vite normally serves the frontend at `http://localhost:5173`.

## Available Frontend Commands

Run these commands from `frontend/`:

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```

## Authentication and Authorization

- Password accounts are supported by sign-up and sign-in.
- Passwords are hashed with bcrypt before storage.
- Successful sign-in returns a JWT.
- The frontend stores the JWT in `localStorage`.
- Axios adds `Authorization: Bearer <token>` to backend requests.
- `/api/auth/me` validates the current token and returns the current user.
- The frontend blocks unauthenticated users and mismatched roles.
- Supported roles are `admin` and `cashier`.

Backend authentication middleware is available in `backend/middleware/auth.js`:

- `protect` verifies the bearer token and attaches the user to `req.user`.
- `requireAdmin` rejects users who are not administrators.

## Development Notes

- Product, category, sale, purchase, and supplier features follow controller-route-model separation.
- Shared UI feedback components live under `frontend/src/components`.
- Backend validation and database errors should be returned in a consistent JSON response shape.
- Uploaded files are stored under `backend/public/uploads`.
- The repository includes installed `node_modules` directories and should generally keep them excluded from source control.
