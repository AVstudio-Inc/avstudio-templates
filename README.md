# AVstudio Templates

The public registry for editable AVstudio projects. Each template has its own GitHub repository, release history and interactive preview. This repository defines how the AVstudio website and VS Code extension discover those releases.

**Publishing** — The [operator guide](docs/publishing.md) covers the shared workflow, Pages and automatic updates to [the catalog](catalog-topics.json). Manage tags in GitHub About → Topics. The sync job also generates catalog-v2.json for older clients. Examples are test data. The v1 catalog remains separate.

## Contract v2

[Contract](docs/contract-v2.md) · [Manifest](schemas/v2/template.schema.json) · [Catalog](schemas/v2/catalog.schema.json) · [Example](examples/v2/template.example.json)

Run `node scripts/check-contract.cjs` with Node 20 or later. Release records still use v1. Use AVstudio to prepare and inspect the actual files locally.

## Contract v1

| Document | Produced by | Purpose | Reference |
| --- | --- | --- | --- |
| `template.json` | Template author | Identity, description and cover page | [Schema](schemas/v1/template.schema.json) · [Example](examples/v1/template.example.json) |
| `release.json` | AVstudio extension | Source revision, builder version and file checksums | [Schema](schemas/v1/release.schema.json) · [Example](examples/v1/release.example.json) |
| `catalog.json` | Registry | Versioned preview, thumbnail and download links | [Schema](schemas/v1/catalog.schema.json) · [Example](examples/v1/catalog.example.json) |

Read the [contract](docs/contract-v1.md) for the repository layout, validation rules and versioning policy. The [publication guide](docs/publishing.md) describes the proposed release process and acceptance checks.

## Using a template

Open the template's own repository to clone it or choose **Use this template**. For a specific published version, download its `project.zip` release asset and extract it into an empty folder. Open the folder containing `AVstudio UI/` in VS Code. Review the template's license and third-party notices before reuse.

## Maintaining the registry

Keep the three schemas together under `schemas/v1/`. Validate each example and the root catalog against the matching JSON Schema Draft 7 definition. Keep test fixtures out of the live catalog. Propose incompatible changes in a new schema directory with updated examples and migration notes.

### Screen filters

See the [screen support plan](docs/screen-support.md) for the v2 authoring, screenshot and gallery rules. Query the local catalog with any of these commands. Add `--catalog examples/v2/catalog.example.json` to try the example.

```sh
node scripts/screens.cjs --category phone --category tablet
node scripts/screens.cjs --category phone --category tablet --category large
node scripts/screens.cjs --resolution 1280x752
```
