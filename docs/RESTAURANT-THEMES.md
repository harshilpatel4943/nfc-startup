# Restaurant themes

Managers can open **Workspace → Adjust theme** to choose Cave, Forest, Ocean,
Plum, Slate, or a custom six-digit hex color. The workspace responds immediately;
the guest color preview supports light and dark mode. Dark remains the initial
workspace and guest appearance.

**Save draft** stores the selection privately. **Publish changes** publishes the
color with the restaurant's other content. The guest shell, menu, decorations,
and portal dialogs use the published palette. The workspace uses neutral
surfaces with the restaurant's accent in either light or dark mode.

`restaurants.theme` stores `{ "accent": "#8C5138" }` by default. Existing Cave
colors remain the fallback. The database accepts only an object containing a
six-digit hex `accent`; clients normalize legacy profiles and drafts. The existing
publication function retains its membership checks and transaction, and preserves
the current theme when an older client omits the field.

Migration `20261221091016_restaurant_brand_theme.sql` has been applied to
`fcaxkeovuiseyojhcaeg`. The updated **sample frontend must be deployed** before
these controls appear on the Vercel restaurant site. No Trianox frontend change
or environment variable is needed for this feature.

Verification:

- Theme normalization, custom-color contrast, and palette isolation tests:
  `node --experimental-strip-types --test tests/restaurant-theme.test.mjs`.
- `supabase/tests/restaurant-theme.sql` verifies draft/publish behavior, backwards
  compatibility, validation, and restaurant/guest access. Fixtures roll back.
- Browser checks used the real workspace and guest components in a temporary
  local fixture: light/dark overview and services, presets/custom inputs, 390px
  layout, Ocean guest colors, and the Wi-Fi portal. The fixture was removed.
- The local guest app also loaded the existing sample restaurant from Supabase
  with no browser errors. No existing restaurant's chosen color was changed.
- Both frontend production builds and the sample TypeScript check passed.
  All 13 theme/auth unit checks, 6 theme database checks, and 10 existing platform
  database checks passed. The sample build retains its existing large-bundle warning.
