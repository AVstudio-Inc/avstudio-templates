# AVstudio template contract v2

Manifest and catalog use schemaVersion 2. Release records retain version 1. For a v1 project, confirm the developer and HTTPS website, select a category, and explicitly save as v2. Keep v1 public readers on catalog.json during migration. Use catalog-topics.json for current clients. No implicit attribution.

[Registry](../README.md) · [Schemas](../schemas/v2/) · [Examples](../examples/v2/) · [Publication guide](publishing.md)

## Source repository

An official template lives in a public, active GitHub template repository named `AVstudio-Inc/<id>-template` with the topic `avstudio-template`. The registry itself remains a regular repository. A template should open directly after cloning.

```text
template.json
README.md
LICENSE
THIRD_PARTY_NOTICES.md
.gitignore
AVstudio UI/
  avstudio.config
  pages/
  ...
```

Keep both source and distributable files for custom elements. Document hardware dependencies and demo data. Review every tracked file and the history before making a repository public. Excluding files from a release archive does not remove them from Git.

## Documents

All files use UTF-8 JSON. Each schema defines its required fields and disallows unknown properties. The integer `schemaVersion` identifies the contract. Consumers must reject unsupported versions. Introduce a new version for incompatible changes.

### Author manifest

The [template schema](../schemas/v2/template.schema.json) applies to `template.json` at the repository root. Keep the lowercase slug `id` stable and match the repository name without its final `-template`. Choose one category and declare supported screens. Omit the tags field. Manage tags under GitHub About → Topics. Synchronization reads Topics on every pass, excludes avstudio and avstudio-template, and keeps the last verified entry if a request fails. Removing all non-system Topics clears the tags. Released manifests with legacy tags remain readable. Topic edits require no release.

Display tags as clickable labels on each template card. Match tag IDs case-insensitively and treat spaces and hyphens alike. A leading # limits text search to tags. Populate the tag filter from the catalog. Require exact membership for every selected tag and combine these criteria with text, category and screen filters.

Names allow 1–60 characters and descriptions 1–200. Both require visible text. Keep the standalone catalog schema in sync with the contract test.

Write developer.name and developer.website explicitly. New official manifests start with the developer default from the schema. JSON Schema defaults are annotations. Never silently attribute missing third-party metadata to AVstudio Inc. Use an HTTPS website with a domain name. Treat it as an external link and display the destination for review. This field conveys attribution only.

Resolve `coverPage` relative to `AVstudio UI/` and verify exact spelling and case. Keep the target inside the project root.

### Screen support

Follow the [screen support plan](screen-support.md). Declare screens as a unique nonempty subset of `["phone", "tablet", "large"]` or exactly one object such as `[{"width":1280,"height":752}]`. Use positive integer CSS pixels up to 8192 per side. Do not use the responsive tag.

### Release record

The [release schema](../schemas/v1/release.schema.json) applies to the `release.json` asset. The release tag `vX.Y.Z` supplies the version `X.Y.Z`. Check that `commit` is the full commit ID the tag resolves to and that the manifest at that commit has the same ID. The installed publisher version is read automatically into release.extensionVersion. Copy that exact value into catalog entry minExtensionVersion. Do not ask authors for a minimum or add it to template.json. This is a conservative installation policy, not evidence that an earlier version fails.

Each entry in `files` describes the final bytes of a release asset by byte count and lowercase SHA-256 digest. Upload these three files alongside the release record.

| Asset | Contents |
| --- | --- |
| `project.zip` | Editable project with `AVstudio UI/avstudio.config` directly under the archive root, user README, license and third-party notices |
| `preview.zip` | Static production build with `index.html` at the archive root |
| `thumbnail.webp` | 640 × 376 cover image captured from the declared page using the selected screen profile |

Keep required empty directories and built custom elements in the project archive. Exclude local environment files, developer settings, build output, OS metadata, publishing metadata and the directories `.git`, `.github`, `.agents` and `.vscode`. The extension installs its current project skills during setup.

### Catalog

The [catalog schema](../schemas/v2/catalog.schema.json) applies to [catalog-topics.json](../catalog-topics.json). Publish at most one current stable release per ID. An empty array is valid. Read author metadata from the tagged manifest and tags from GitHub Topics. Generate catalog-v2.json with empty tag arrays for older clients. The version, byte count and SHA-256 digest refer to the downloadable project archive. Use the explicit release asset URL ending in `/releases/download/vX.Y.Z/project.zip`. Use version-specific preview and thumbnail URLs from the verified deployment.

The registry sets `publishedAt` from the verified GitHub Release `published_at` for the exact tag. Store the UTC timestamp as `YYYY-MM-DDTHH:mm:ssZ`. The field is optional for older catalog entries. It belongs only in the catalog. A refresh, a Pages rebuild or a repository commit must preserve it. Display the UTC date as Updated next to the version.

Validate URLs with an HTTPS URL parser and check approved hosts, repository ownership and paths separately from schema validation. Reject duplicate IDs, mismatched tags and missing files. Example URLs, zero hashes, commit IDs and sizes in the fixtures are illustrative. Never register the fixtures.

## Installing safely

Verify size and digest before extraction. Reject absolute paths, parent traversal, links, duplicate destinations and oversized expanded contents. Extract to a temporary directory, check the project structure and install into an empty destination without overwriting user files. An installed project is an independent copy. Updating the catalog never changes an existing installation.

Gallery pages and file layout are defined in the [gallery plan](screen-support.md#gallery). The wizard embeds the gallery in preview.zip.
