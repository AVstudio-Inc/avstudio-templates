# Publishing a template

[Contract v1](contract-v1.md) · [Registry](../README.md)

This is the proposed workflow for the first pilot. The extension commands and Actions workflows are not included in the contract release.

## 1. Prepare locally in AVstudio

Save all documents and select one clean commit for the release. Validate the manifest, project references, assets and custom element bundles. Check redistribution rights and third-party notices. Use public demo data. Verify that neither archive includes credentials, private addresses, personal metadata or remote logging configuration.

Package the editable sources separately from the production build. Serve the extracted preview under a nested URL. Check navigation, controls and portrait layout without real hardware. Wait for fonts, media and entrance animations before capturing the cover. Prepare the four [release assets](contract-v1.md#release-record) and inspect them before upload.

## 2. Release from the extension

After author approval, recheck the commit and checksums. Create a draft release in the template repository, attach all four assets and verify them before publication. Tag the exact source commit. Use a new version for corrections. Keep published versions reproducible.

## 3. Deploy prepared files

On a published release, the template repository calls a shared workflow pinned to a reviewed commit in this registry. Restrict publishing to approved repositories of AVstudio-Inc. Check the asset digests and archive paths. Deploy the extracted preview, thumbnail and release record under a versioned path. Preserve the previously advertised version until the new one passes verification. Confirm the host allows the intended use. No AVstudio build or private builder access is required in Actions.

## 4. Synchronize the catalog

Start with a manually triggered registry sync for the pilot. Add scheduled discovery of eligible public repositories after the pilot. Read public data with pagination. No template needs write access to this registry. Keep editorial controls separate from generated records.

Verify the release assets and deployed release marker, load the preview and thumbnail anonymously, then validate and publish the whole catalog in one update. Do not execute template code with registry write permissions. Serialize updates, ignore repeated or stale releases and retain the last working record when a check fails. Hide or remove entries only by explicit editorial decision.

## Pilot acceptance

- Clone, GitHub template creation and the project ZIP each produce a usable project.
- The public preview works from its nested path and makes no requests to private devices.
- The catalog links to the correct version and both consumers can fetch the image and ZIP.
- A second release updates one entry. A repeat sync produces no duplicate.
- A broken hash, missing thumbnail or failed deployment leaves the previous entry available.
