# Screen support · implementation plan

## Authoring
Use the unpublished v2 manifest and catalog. Keep v1 unchanged. Require at least one of Phones, Tablets (including touch panels) and Large Screens (PCs, TVs and larger displays), or one specific width and height in CSS pixels. Specific Resolution excludes all categories. Avoid inferring support from page layout or the former responsive tag. Migrate by selecting supported screens explicitly.

## Local review
Capture one image per page. Use the first supported preset in this order: tablet (1280 × 752), large (1280 × 720), phone (390 × 844). For a specific resolution capture its exact dimensions. Verify other supported layouts separately in Live Preview. Keep the 640 × 376 catalog cover and all four release files. Recheck after changing screens or recapturing.

## Catalog
Copy screens and optional fullyAdaptive into each listing. Use the same labels and order in filters and on cards (Phones, Tablets, Large screens, Fully adaptive or an exact resolution). Fully adaptive is an additional author confirmation of continuous resizing across all three. Omitted means unconfirmed. Include intermediate and rotated checks before confirming. Screens are a layout claim, not hardware or remote-control certification.

Use scripts/screens.cjs as the reference predicate for both future gallery clients. Selected categories must all be supported. Exact resolution matches a declared width and height in that order. It never matches just because a test preset shares that size. Fully adaptive only requires explicit confirmation and all three categories. Treat absent legacy fields as unknown. Clear mutually exclusive filters when switching. Keep catalog searches independent of free-text tags.

## Gallery
Authors choose a cover page and optional additional galleryPages. Capture the cover first, then each selected page once at the preferred size using a fresh direct navigation. Omit subpages unless independently navigable. Review all frames before export. The capture limit is 16,777,216 pixels per frame in the local wizard.

Include gallery.json and gallery/{pageIndex}-{screen}.webp in preview.zip only. Deploy them with the static preview. The catalog galleryUrl points to gallery.json (older entries can fall back to thumbnailUrl). Its schemaVersion is 1 and images is an ordered list of {page, title, screen, width, height, primary, src}. Resolve src relative to galleryUrl. Only the cover page's preferred screen has primary set to true. For legacy multi-screen galleries show only the preferred screen for each page. Load the small thumbnail in search results and request gallery images on demand in template details.
