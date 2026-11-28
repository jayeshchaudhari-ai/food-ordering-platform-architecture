# Food Ordering Platform

Multitier full ordering platform for independent restaurant is a full-stack food ordering and restaurant operations platform consisting of customer, rider, restaurant/admin, and room-service interfaces. The applications communicate with a shared Express API, MongoDB Atlas data models, Socket.IO real-time events, and Razorpay payments.

## Repository Layout

| Directory | Interface / responsibility |
|---|---|
| `Customer-Delivery-App-master/` | Customer web app built with React and Vite |
| `Customer-App-Mobile/` | Customer mobile app built with React Native and Expo |
| `Rider-App/` | Rider mobile app built with React Native and Expo |
| `Restaurant-App-main/` | Restaurant and admin dashboard built with React and Vite |
| `Food-App-Api-main/` | Express, Mongoose, Socket.IO, and payment API |

## Core Features

- Password, OTP, Google, and customer-profile authentication
- Menu browsing, categories, cart, addresses, reviews, banners, and promotions
- Razorpay order creation, verification, payment status, and refunds
- Rider registration, document verification, availability, earnings, and order history
- Real-time order updates, rider assignment, rider status, and tracking
- Restaurant menu and pricing management, charges, banners, and operating settings
- Admin accounts and role management
- Room guest check-in, check-out, validation, and room-service operations
- Push notifications and live in-app notifications
- Cloudinary-backed image uploads and MongoDB Atlas storage

## System Architecture

```mermaid
flowchart LR
    C[Customer Web] -->|HTTP / WebSocket| API[Express API]
    CM[Customer Mobile] -->|HTTP / WebSocket| API
    R[Rider Mobile] -->|HTTP / WebSocket| API
    A[Restaurant / Admin] -->|HTTP / WebSocket| API

    API --> DB[(MongoDB Atlas)]
    API --> CLOUD[Cloudinary Media]
    API <-->|Payments| RP[Razorpay]
    API <-->|Live events| SIO[Socket.IO]
    API --> PUSH[Push Notifications]

    SIO --> C
    SIO --> CM
    SIO --> R
    SIO --> A

    subgraph External Services
        DB
        CLOUD
        RP
        PUSH
    end
```

### Real-Time Flow

1. The customer creates an order through the REST API.
2. Socket.IO notifies the admin room and available rider rooms.
3. A verified rider accepts or declines the order.
4. Status changes are broadcast to the customer, rider, and admin surfaces.
5. The customer tracks status and rider progress from the order/tracking views.

## MongoDB Collections

The API uses Mongoose models in `Food-App-Api-main/src/models/`.

| Collection/model | Purpose | Main relationships |
|---|---|---|
| `Customer` | Customer identity, profile, authentication, and block state | Referenced by orders, addresses, reviews |
| `Address` | Saved delivery addresses and default-address selection | Belongs to a customer |
| `Dish` | Menu items, category, price, image, and availability | Appears in orders |
| `Order` / `OrderSchema` | Cart items, customer, pricing, status, payment, and rider | Customer -> order -> rider/address/payment |
| `Rider` | Rider profile, vehicle, verification, status, and location | Assigned to orders |
| `RiderOrderNotification` | Rider-targeted order notifications and acceptance state | Order and rider references |
| `RealTimeTracking` | Live order or location tracking events | Order and rider references |
| `Payment` | Razorpay transaction and verification details | Linked to an order/customer |
| `Refund` | Refund request, status, and gateway response | Linked to payment/order/customer |
| `Admin` | Admin login and role-based permissions | Controls restaurant resources |
| `Banner` | Active promotional or carousel banners | Public/admin banner APIs |
| `Promocode` | Coupon rules, usage, validity, and limits | Validated during checkout |
| `Charges` | Delivery and other configurable fee rules | Used during charge calculation |
| `Review` | Ratings, comments, media, and review metadata | Customer and order/dish context |
| `Restaurant` | Restaurant location and business information | Restaurant-wide operations |
| `RestaurantSettings` | Hours, status, contact, address, and tracking settings | Single/current restaurant configuration |
| `RoomGuest` | Room guest check-in, check-out, and validation | Room-service operations |

### Authentication and Customers

| Module | Key endpoints |
|---|---|
| OTP/auth | `POST /api/send-otp`, `POST /api/verify-otp`, `POST /api/complete-registration`, `POST /api/google-login`, `POST /api/check-user` |
| Customers | `GET /api/customer`, `POST /api/addcustomer`, `POST /api/dologin`, `PUT /api/update-profile/:id`, `POST /api/complete-password-registration`, `POST /api/isblock`, `DELETE /api/deletecustomer` |
| Admin auth | `POST /api/admin/login`, `POST /api/admin/setup`, `GET /api/admin/profile`, `PUT /api/admin/profile` |
| Admin management | `GET/POST /api/admin/all`, `PUT /api/admin/update/:adminId`, `PUT /api/admin/toggle-status/:adminId`, `DELETE /api/admin/delete/:adminId` |

### Catalog and Restaurant Content

| Module | Key endpoints |
|---|---|
| Dishes | `GET /api/dishes`, `POST /api/adddish`, `POST /api/bulkimport`, `PUT /api/updateprice`, `PUT /api/updateavailability`, `PUT /api/updateitemorder`, `PUT /api/updatecategoryorder`, `PUT /api/updatedish`, `DELETE /api/deletedish` |
| Banners | `GET /api/banners/active`, `GET /api/banners/`, `POST /api/banners/`, `PUT /api/banners/:id`, `DELETE /api/banners/:id` |
| Restaurants | `GET /api/restaurants/all`, `GET /api/restaurants/nearby`, `GET /api/restaurants/:restaurantId`, admin create/update/delete routes |
| Settings | `GET /api/restaurant-settings/current`, `GET /api/restaurant-settings/status`, `PUT /api/restaurant-settings/update`, `PATCH /api/restaurant-settings/status`, reset/history/tracking/analytics routes |
| Charges | `GET /api/charges/`, `POST /api/charges/`, `POST /api/charges/calculate` |

### Orders, Addresses, and Reviews

| Module | Key endpoints |
|---|---|
| Orders | `GET /api/orders`, `POST /api/addorder`, `PUT /api/updatestatus/:id`, `PUT /api/updatepayment/:id`, `DELETE /api/deleteorder`, `GET /api/orders/count/:customerId` |
| Rider assignment | `GET /api/rider/:riderId`, `POST /api/assign/:orderId`, `POST /api/notify-riders/:orderId`, `POST /api/unassign/:orderId` |
| Addresses | `POST /api/addresses/add`, `GET /api/addresses/customer/:customerId`, `GET /api/addresses/default/:customerId`, `PUT /api/addresses/update/:addressId`, `DELETE /api/addresses/delete/:addressId`, `PATCH /api/addresses/set-default/:addressId` |
| Reviews | `GET /api/reviews/displayreviews`, `GET /api/reviews/stats`, `POST /api/reviews/addReview`, `DELETE /api/reviews/deletereview/:id` |

### Payments and Promocodes

| Module | Key endpoints |
|---|---|
| Payments | `POST /api/payments/create-order`, `POST /api/payments/verify`, `GET /api/payments/status/:orderId`, `GET /api/payments/methods`, `PUT /api/payments/status/:orderId` |
| Refunds | `POST /api/payments/refund`, `GET /api/payments/refund/status/:refundId`, customer, order, and eligibility refund routes |
| Promocodes | Public `GET /api/promocodes/public`, `POST /api/promocodes/validate`, `POST /api/promocodes/apply`; admin CRUD under `/api/promocodes/admin` |

### Riders

| Module | Key endpoints |
|---|---|
| Account | `POST /api/rider/register`, `POST /api/rider/login`, `GET /api/rider/profile`, `POST /api/rider/register-push-token` |
| Orders | `GET /api/rider/orders/available`, `GET /api/rider/orders/active`, `POST /api/rider/orders/accept`, `POST /api/rider/orders/decline`, `GET /api/rider/orders/:orderId`, `PUT /api/rider/orders/:orderId/status` |
| Operations | `PUT /api/rider/status`, `GET /api/rider/earnings`, `GET /api/rider/history` |

### Room Service

| Module | Key endpoints |
|---|---|
| Room guests | `POST /api/room-guests/check-in`, `PUT /api/room-guests/check-out/:id`, `GET /api/room-guests/active`, `POST /api/room-guests/validate` |

## Interface Gallery

Replace the existing/placeholder media below with production screenshots or short GIF demonstrations. Captured media should show a logged-in state, representative data, and an order-flow step.

Recommended media paths:

- `docs/screenshots/customer-web.png` or `docs/screenshots/customer-web.gif`
- `docs/screenshots/customer-mobile.png` or `docs/screenshots/customer-mobile.gif`
- `docs/screenshots/rider-mobile.png` or `docs/screenshots/rider-mobile.gif`
- `docs/screenshots/restaurant-admin.png` or `docs/screenshots/restaurant-admin.gif`

## Local Development

### Requirements

- Node.js 20.x
- npm
- MongoDB Atlas account and connection string
- Razorpay test credentials
- Optional: Cloudinary credentials, Twilio credentials, Google Maps/Firebase configuration

### 1. Start the API

```powershell
cd "Food-App-Api-main"
npm install
copy env.example .env
npm run dev
```

Configure `.env` with at least:

```dotenv
MONGODB_URI=<MongoDB Atlas connection string>
RAZORPAY_KEY_ID=<Razorpay key id>
RAZORPAY_KEY_SECRET=<Razorpay key secret>
PORT=5001
NODE_ENV=development
```

The API will run on `http://localhost:5001`.

### 2. Start the Restaurant/Admin App

```powershell
cd "Restaurant-App-main"
npm install
npm run dev
```

### 3. Start the Customer Web App

```powershell
cd "Customer-Delivery-App-master"
npm install
npm run dev
```

### 4. Start the Customer Mobile App

```powershell
cd "Customer-App-Mobile"
npm install
npx expo start
```

### 5. Start the Rider Mobile App

```powershell
cd "Rider-App"
npm install
npx expo start
```

## Socket.IO Events

The server joins clients into role-specific rooms:

- `customer-<customerId>`
- `admin-room`
- `riders-room`
- `rider-<riderId>`

Key event directions include join/room acknowledgement, order updates, rider status updates, rider acceptance, order assignment, new-order notifications, and status-change broadcasts.

## Security and Configuration Notes

- Do not commit real database, JWT, Razorpay, Cloudinary, Twilio, Google, or Firebase secrets.
- Use environment variables or a local `.env` file for backend credentials.
- JWT-protected routes use customer, rider, or admin middleware as appropriate.
- Restrict CORS origins in production.
- Merchant credentials should use Razorpay test mode during development.
- Media uploads are handled through Multer/Cloudinary, while static API uploads are exposed from `/uploads`.

## Production Build

```powershell
cd "Restaurant-App-main"
npm run build

cd "..\Customer-Delivery-App-master"
npm run build

cd "..\Food-App-Api-main"
npm start
```
