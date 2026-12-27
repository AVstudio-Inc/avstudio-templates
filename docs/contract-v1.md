# AVstudio template contract v1

[Registry](../README.md) · [Schemas](../schemas/v1/) · [Examples](../examples/v1/) · [Publication guide](publishing.md)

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

All files use UTF-8 JSON. Each schema defines its required fields and disallows unknown properties. The integer `schemaVersion` identifies the contract. Consumers must reject unsupported versions. Add incompatible revisions alongside v1.

### Author manifest

The [template schema](../schemas/v1/template.schema.json) applies to `template.json` at the repository root. Keep the lowercase slug `id` stable and match the repository name without its final `-template`. Category and tags are slugs. Resolve `coverPage` relative to `AVstudio UI/` and verify exact spelling and case. Keep the target inside the project root.

### Release record

The [release schema](../schemas/v1/release.schema.json) applies to the `release.json` asset. The release tag `vX.Y.Z` supplies the version `X.Y.Z`. Check that `commit` is the full commit ID the tag resolves to and that the manifest at that commit has the same ID. The extension version records the builder used. It does not define the minimum version needed by the user.

Each entry in `files` describes the final bytes of a release asset by byte count and lowercase SHA-256 digest. Upload these three files alongside the release record.

| Asset | Contents |
| --- | --- |
| `project.zip` | Editable project with `AVstudio UI/avstudio.config` directly under the archive root, user README, license and third-party notices |
| `preview.zip` | Static production build with `index.html` at the archive root |
| `thumbnail.webp` | 640 × 376 cover image captured from the declared page at 1280 × 752 |

Keep required empty directories and built custom elements in the project archive. Exclude local environment files, developer settings, build output, OS metadata, publishing metadata and the directories `.git`, `.github`, `.agents` and `.vscode`. The extension installs its current project skills during setup.

### Catalog

The [catalog schema](../schemas/v1/catalog.schema.json) applies to [catalog.json](../catalog.json). Publish at most one current stable release per ID. An empty array is valid. Read author metadata from the tagged manifest. The version, byte count and SHA-256 digest refer to the downloadable project archive. Use the explicit release asset URL ending in `/releases/download/vX.Y.Z/project.zip`. Use version-specific preview and thumbnail URLs from the verified deployment.

Validate URLs with an HTTPS URL parser and check approved hosts, repository ownership and paths separately from schema validation. Reject duplicate IDs, mismatched tags and missing files. Example URLs, zero hashes, commit IDs and sizes in the fixtures are illustrative. Never register the fixtures.

## Installing safely

Verify size and digest before extraction. Reject absolute paths, parent traversal, links, duplicate destinations and oversized expanded contents. Extract to a temporary directory, check the project structure and install into an empty destination without overwriting user files. An installed project is an independent copy. Updating the catalog never changes an existing installation.
