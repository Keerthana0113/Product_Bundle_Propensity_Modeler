# Linear Regression Model Evaluation Report

- **Model:** LinearRegression (StandardScaler Pipeline)
- **Target:** expected_bundle_revenue (per bundle order)
- **Train / Test Split:** 1093 / 274 bundle-month cohorts
- **MAE:** 22.7621
- **MSE:** 1040.0150
- **RMSE:** 32.2493
- **R² Score:** 0.5862

## Standardized Feature Coefficients
| Feature | Coefficient |
|---|---:|
| bundle_size | 41.1436 |
| avg_item_price | 26.1283 |
| bundle_unit_price_sum | -19.1622 |
| prior_avg_bundle_qty | -6.7487 |
| rule_lift | -6.6464 |
| rule_support | 4.4677 |
| prior_expected_revenue_proxy | 4.4567 |
| rule_confidence | -3.4247 |
| avg_item_popularity | 2.3204 |
| is_peak_season | 1.6547 |
| month | -1.5600 |