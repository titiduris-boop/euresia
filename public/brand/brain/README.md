# Eurésia — Brain 3D assets V1

Production assets for the `Mon cerveau` experience.

## Files

- `brain-global.webp` — global multicolour brain used on the main Brain overview.
- `brain-history.webp` — Histoire focus.
- `brain-geography.webp` — Géographie focus.
- `brain-science.webp` — Sciences focus.
- `brain-arts-culture.webp` — Arts & Culture focus.
- `brain-economy.webp` — Économie focus.
- `brain-politics-institutions.webp` — Politique & Institutions focus.
- `brain-sport.webp` — Sport focus.

All assets:
- are transparent-background WebP files;
- use the same viewing angle and Eurésia neon/cosmic visual language;
- are intended for `next/image`;
- should be rendered as product visuals, not as semantic diagrams.

Recommended target path in the repository:

`public/brand/brain/`

Recommended mapping should be centralized in one component/helper rather than duplicated across views.

## Rating layers (V3)

`layers/brain-base.webp` and `layers/brain-layer-*.webp` are internal derivatives of the Eurésia illustrations above. The base is the global illustration; each transparent domain layer is extracted from its matching focus illustration by its distinctive domain color. They share the original 1254 × 1254 canvas and are aligned pixel-for-pixel.

| Layer | Domain | Source |
| --- | --- | --- |
| `brain-layer-history.webp` | Histoire | `brain-history.webp` |
| `brain-layer-geography.webp` | Géographie | `brain-geography.webp` |
| `brain-layer-economics.webp` | Économie | `brain-economy.webp` |
| `brain-layer-science.webp` | Sciences | `brain-science.webp` |
| `brain-layer-arts-culture.webp` | Arts & Culture | `brain-arts-culture.webp` |
| `brain-layer-politics-institutions.webp` | Politique & Institutions | `brain-politics-institutions.webp` |
| `brain-layer-sport.webp` | Sport | `brain-sport.webp` |

The layers preserve the source transparent background and are decorative only. The React visual applies the continuous absolute rating intensity; score text remains the accessible source of truth.
