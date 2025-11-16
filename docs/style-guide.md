# Style Guide Updates

## Color, Typography, and Spacing
- Colors follow existing theme tokens: `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `primary`.
- Typography keeps existing sizes and weights; tabs increase size to `sm:text-base` for better visibility.
- Spacing: interactive controls maintain `min-h-12` (~48px) on mobile; buttons stacked with `gap-4` on mobile.

## Components
- Tabs
  - Active: higher contrast with `data-[state=active]:border-primary` and bottom indicator.
  - Motion: subtle `hover:translate-y-[1px]` and `focus-visible:scale-[.99]`.
- Cards
  - Catalog cards: `min-h-[280px]`, maintain `p-4` internal padding.
  - Mobile list cards: `min-h-[120px]`, no truncation on names.

## Layout
- Mobile-first using Flexbox/Grid.
- Manage Products buttons: `flex-col gap-4 sm:flex-row sm:gap-2`.

## Accessibility
- Touch targets ≥48x48px (`min-h-12`).
- Contrast preserved with theme-aware classes; active indicators added.