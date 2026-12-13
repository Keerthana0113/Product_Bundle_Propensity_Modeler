import re
from typing import Dict, List, Optional, Tuple
import pandas as pd

# Canonical column aliases for automatic schema detection across diverse retail datasets
CANONICAL_SYNONYMS: Dict[str, List[str]] = {
    "invoice": [
        "invoice", "invoiceno", "invoice_no", "invoiceid", "invoice_id",
        "orderid", "order_id", "transactionid", "transaction_id", "receipt", "billno"
    ],
    "stock_code": [
        "stockcode", "stock_code", "productid", "product_id", "sku",
        "itemid", "item_id", "productcode", "product_code"
    ],
    "description": [
        "description", "productname", "product_name", "itemname", "item_name",
        "product", "item", "title", "goods"
    ],
    "quantity": ["quantity", "qty", "units", "count", "item_qty", "order_qty"],
    "price": [
        "price", "unitprice", "unit_price", "item_price", "rate",
        "cost", "amount_per_unit"
    ],
    "invoice_date": [
        "invoicedate", "invoice_date", "orderdate", "order_date", "date",
        "transactiondate", "transaction_date", "timestamp", "purchasedate"
    ],
    "customer_id": [
        "customerid", "customer_id", "custid", "cust_id", "userid",
        "user_id", "clientid", "client_id", "buyer_id"
    ],
    "country": ["country", "region", "location", "market", "territory"],
    "category": ["category", "department", "product_category", "segment", "type"],
}


def _normalize_col_name(col: str) -> str:
    return re.sub(r"[^a-z0-9]", "", str(col).strip().lower())


def detect_column_mapping(
    columns: List[str],
    custom_mapping: Optional[Dict[str, str]] = None,
) -> Tuple[Dict[str, Optional[str]], Dict[str, str]]:
    """
    Automatically identify canonical retail columns from arbitrary CSV/Excel headers.
    Returns:
      - mapping: canonical_name -> original_column_name (or None if missing)
      - inverse_mapping: original_column_name -> canonical_name
    """
    custom_mapping = custom_mapping or {}
    norm_to_orig = {_normalize_col_name(c): str(c) for c in columns}
    mapping: Dict[str, Optional[str]] = {k: None for k in CANONICAL_SYNONYMS}

    # Apply explicit user mapping first if valid
    for canonical, orig_col in custom_mapping.items():
        if canonical in mapping and orig_col in columns:
            mapping[canonical] = orig_col

    # Auto-detect remaining columns
    used_orig = {v for v in mapping.values() if v is not None}
    for canonical, aliases in CANONICAL_SYNONYMS.items():
        if mapping[canonical] is not None:
            continue
        for alias in aliases:
            norm_alias = _normalize_col_name(alias)
            if norm_alias in norm_to_orig and norm_to_orig[norm_alias] not in used_orig:
                mapping[canonical] = norm_to_orig[norm_alias]
                used_orig.add(norm_to_orig[norm_alias])
                break

    # Fallback substring matching if exact normalized match missed
    for canonical, aliases in CANONICAL_SYNONYMS.items():
        if mapping[canonical] is not None:
            continue
        for norm_col, orig_col in norm_to_orig.items():
            if orig_col in used_orig:
                continue
            if any(_normalize_col_name(a) in norm_col for a in aliases):
                mapping[canonical] = orig_col
                used_orig.add(orig_col)
                break

    inverse = {orig: canon for canon, orig in mapping.items() if orig is not None}
    return mapping, inverse


def apply_column_mapping(
    df: pd.DataFrame,
    custom_mapping: Optional[Dict[str, str]] = None,
) -> Tuple[pd.DataFrame, Dict[str, Optional[str]]]:
    mapping, inverse = detect_column_mapping(list(df.columns), custom_mapping)
    renamed = df.rename(columns=inverse).copy()
    return renamed, mapping
