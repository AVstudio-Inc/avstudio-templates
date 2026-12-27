# AVstudio Templates

The public registry for editable AVstudio projects. Each template has its own GitHub repository, release history and interactive preview. This repository defines how the AVstudio website and VS Code extension discover those releases.

**Status** — Contract v1. The [catalog](catalog.json) starts empty. The examples below are test data. Publishing and synchronization are planned.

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
