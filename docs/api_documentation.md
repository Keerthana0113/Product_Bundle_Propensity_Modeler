# API Documentation — Product Bundle Propensity Modeler

Base URL (through Vite proxy or Express server): `http://127.0.0.1:5000/api`

## Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a customer account (returns JWT + user) |
| POST | `/api/auth/login` | Public | Authenticate user and return JWT |
| GET | `/api/auth/me` | Bearer JWT | Get current authenticated user profile |
| PUT | `/api/auth/profile` | Bearer JWT | Update name, phone, and shipping address |
| POST | `/api/auth/forgot-password` | Public | Generate password reset token |
| POST | `/api/auth/reset-password` | Public | Reset password using reset token |

## Products & Categories
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/products` | Public | Paginated list with `search`, `category`, `sort`, `withBundlesOnly`, `featured`, `trending` |
| GET | `/api/products/categories` | Public | List active product categories with counts |
| GET | `/api/products/:id` | Public | Get single product by MongoDB `_id` or `stockCode` |
| POST | `/api/products` | Admin JWT | Create new product |
| PUT | `/api/products/:id` | Admin JWT | Update product metadata, price, stock, availability |
| DELETE | `/api/products/:id` | Admin JWT | Delete product |
| POST | `/api/products/:id/image` | Admin JWT | Upload product image (multipart `image`) |

## Bundle Recommendations & RAG Explanations
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/recommendations/featured-bundles` | Public | Top ranked storewide bundles hydrated with MongoDB products |
| GET | `/api/recommendations/:productId` | Public | FP-Growth + Linear Regression ranked bundles for product |
| GET | `/api/recommendations/:productId/explanation` | Public | RAG-grounded explanation with Support, Confidence, Lift & Predicted Revenue |

## Shopping Cart & Orders
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/cart` | Bearer JWT | Get user's persistent MongoDB cart with bundle discount |
| POST | `/api/cart` | Bearer JWT | Add single item or `{ items: [...] }` bundle selection to cart |
| PUT | `/api/cart/:itemId` | Bearer JWT | Update item quantity |
| DELETE | `/api/cart/:itemId` | Bearer JWT | Remove cart item |
| DELETE | `/api/cart` | Bearer JWT | Clear cart |
| POST | `/api/orders` | Bearer JWT | Place order from cart (`Cash on Delivery` or `Demo Card Payment`) |
| GET | `/api/orders` | Bearer JWT | List customer's orders (or all orders for admin) |
| GET | `/api/orders/:id` | Bearer JWT | Get order details + 7-stage status timeline |
| PUT | `/api/orders/:id/status` | Admin JWT | Update order status across 7 lifecycle stages |
| POST | `/api/orders/:id/cancel` | Bearer JWT | Cancel eligible order (`Order Placed`, `Confirmed`, `Processing`) |

## Dataset, FP-Growth, ML Regression & AI (Admin + Storefront)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/overview` | Admin JWT | Live MongoDB KPIs and order status breakdown |
| POST | `/api/dataset/upload` | Admin JWT | Upload CSV/Excel dataset, run EDA + preprocessing, sync MongoDB |
| GET | `/api/dataset/summary` | Admin JWT | Dataset metadata, column mapping, preprocessing summary |
| GET | `/api/dataset/eda` | Admin JWT | Full EDA metrics, chart series, and Matplotlib plot URLs |
| GET | `/api/dataset/download-cleaned` | Admin JWT | Download `cleaned_transactions.csv` |
| POST | `/api/fp-growth/run` | Admin JWT | Rerun FP-Growth with custom `min_support`, `min_confidence`, `max_len` |
| GET | `/api/fp-growth/itemsets` | Public | Retrieve frequent itemsets |
| GET | `/api/fp-growth/rules` | Public | Retrieve association rules with Support, Confidence, Lift, Leverage, Conviction |
| POST | `/api/ml/train` | Admin JWT | Retrain Linear Regression bundle revenue model |
| GET | `/api/ml/metrics` | Public | Get MAE, MSE, RMSE, R², coefficients, and plot URLs |
| GET | `/api/ml/predictions` | Public | Get bundle revenue predictions |
| GET | `/api/rag/status` | Public | FAISS vector index document breakdown and status |
| POST | `/api/rag/rebuild` | Admin JWT | Rebuild FAISS RAG index |
| POST | `/api/rag/query` | Public | Query FAISS semantic + entity retrieval |
| POST | `/api/ai/chat` | Public | Generative AI shopping & analytics assistant |
