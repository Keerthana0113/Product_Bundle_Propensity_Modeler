# Linear Regression Model Evaluation Report

- **Model:** LinearRegression (StandardScaler Pipeline)
- **Target:** expected_bundle_revenue (per bundle order)
- **Train / Test Split:** 1093 / 274 bundle-month cohorts
- **MAE:** 25.5384
- **MSE:** 1462.6020
- **RMSE:** 38.2440
- **R² Score:** 0.4499

## Standardized Feature Coefficients
| Feature | Coefficient |
|---|---:|
| bundle_size | 43.6903 |
| avg_item_price | 25.5710 |
| bundle_unit_price_sum | -18.7710 |
| rule_lift | -7.7711 |
| prior_avg_bundle_qty | -6.6540 |
| rule_support | 4.9273 |
| rule_confidence | -4.2434 |
| prior_expected_revenue_proxy | 3.1772 |
| is_peak_season | 1.5401 |
| month | -1.5148 |
| avg_item_popularity | 0.9938 |