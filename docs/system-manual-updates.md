# Inventory Management Enhancements

## Sorting System
- Manage Products & Manage Stocks now support sorting:
  - Name (A–Z / Z–A)
  - Quantity (High→Low / Low→High)
  - Price (High→Low / Low→High)
  - Last Updated (Newest / Oldest)
  - Tag-based
- Sorting persists via local storage and works server-side for performance.

## Tag Management
- Tag autocomplete in Add Product and Add Loose Product:
  - Shows matching existing tags as you type
  - Click to add to the tag list; hover feedback
  - Still allows adding new tags when no match exists

## Tag Visibility
- Product Catalog tag tooltips use high-contrast styling with shadow for readability.

## Testing
- Scripts:
  - `scripts/test-sorting.js` validates server-side sorting
  - `scripts/verify.js` checks endpoint health and tag presence

## Notes
- Keep using `getProducts({ sort, tag, search })` and `getTags()` from ProductContext for consistent behavior.