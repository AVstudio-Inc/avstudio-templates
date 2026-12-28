# Publishing a template

[Contract v2](contract-v2.md) · [Registry](../README.md)

This is the proposed workflow for the first pilot. Use AVstudio: 🅰🆅 Prepare Template Release for the local review. The extension can upload after confirmation. Manual draft upload is also supported. The shared workflow validates the draft, publishes and deploys only when requested.

## 1. Prepare locally in AVstudio

Save all documents and select one clean commit for the release. Validate the manifest, project references, assets and custom element bundles. Check redistribution rights and third-party notices. Use public demo data. Verify that neither archive includes credentials, private addresses, personal metadata or remote logging configuration.

Package the editable sources separately from the production build. Serve the extracted preview under a nested URL. Check navigation, controls and portrait layout without real hardware. Wait for fonts, media and entrance animations before capturing the cover. Prepare the four [release assets](contract-v2.md#release-record) and inspect them before upload.

## 2. Review locally and approve

Build completion stops at review. No Git push, tag, draft, upload or deployment occurs during preparation. Keep the source commit local until the author approves public exposure.

1. Show the repository, commit, version, changes, build log, warnings and failures. Block publication on errors or missing artifacts.
2. Display the catalog card with the actual thumbnail, developer name and website, description and category. Review Topics under About on GitHub. The registry synchronizes them independently of releases. List the archive contents, sizes and hashes.
3. Open the extracted production preview on localhost under its nested path. Test room navigation, a control, mobile layout and offline demo behavior. Check the editable project separately in a clean folder.
4. Export the reviewed folder or go back to edit. Only an explicit publish action authorizes a transfer. Cancelling leaves everything local. Invalidate approval if the destination, version, source revision, working tree or any reviewed file changes.

### Local checks available now

Run from this registry with Node.js 20+, Git and Info-ZIP unzip. Use trusted local build outputs only.

```sh
node scripts/check-contract.cjs
node scripts/review.cjs "/path/to/project"
node scripts/review.cjs "/path/to/project" "/path/to/release-files"
```

The first project check works before commit. The second requires a clean checkout and four prepared files. It checks release identity, sizes, hashes, ZIP listings and WebP dimensions and required project contents. It does not build, run the preview, scan secrets, decode video or publish. These checks supplement the manual review.

## 3. Connect a template once

Add the approved template ID to approved.json on the registry main branch. Use only public AVstudio-Inc repositories named ID-template. Commit and push the registry first. Copy examples/v2/publish.yml into the template as .github/workflows/publish.yml, replacing **both** REGISTRY_SHA values with the same full reviewed registry commit. Commit before preparing the release. Keep this pin up to date.

Enable Actions, allow reusable workflows and the official checkout, upload-pages-artifact and deploy-pages actions. In each template choose **Settings → Pages → GitHub Actions** and allow deployments from main in the github-pages environment. Use default github.io project URLs. Allow the registry Actions bot to push catalog-topics.json and catalog-v2.json on main. Branch protection can block that push. No shared write token is required.

## 4. Publish the reviewed release

In **AVstudio: 🅰🆅 Prepare Template Release**, choose **Publish to GitHub** after local review. Sign in with GitHub CLI and configure Git push access. Use a clean main branch and a single matching GitHub origin. Check the active account, the public destination, the outgoing history, the commit and the release digest in the confirmation dialog.

Confirming authorizes a fast-forward push if needed, creation or resumption of the matching draft, upload of missing reviewed files and a workflow dispatch with Publish enabled. The extension checks the uploaded sizes and SHA-256 digests. Use **Open GitHub Actions** to monitor the result. A dispatch acknowledgement alone does not establish deployment success.

Cancelling the confirmation makes no remote changes. If a later step fails, the push or draft may already exist. Keep the review open to retry with identical bytes. Check Actions first if dispatch status is uncertain. Existing tags, published versions and conflicting assets block automatic retries.

### Manual alternative

The extension exports four files locally. Only after explicit approval push the clean reviewed main revision, then from the template root use a new version, with OUT pointing at that export.

```sh
gh release create v1.0.0 --draft --target "$(git rev-parse HEAD)" --title v1.0.0 --notes-file /path/to/reviewed-notes.md "$OUT/project.zip" "$OUT/preview.zip" "$OUT/thumbnail.webp" "$OUT/release.json"
shasum -a 256 "$OUT/release.json"
```

In **Actions → Publish template** on main enter the tag and local digest. First run with Publish unchecked. This reads the private draft using the template token and stages files on a temporary runner only. Recheck the version and digest and run with Publish checked to publish the draft and deploy Pages. If a deployment fails after publication, retry with the identical inputs. Never replace published files. A failed deployment cannot undo a public release.

The site contains current.json plus vX.Y.Z/ with the preview, gallery.json, gallery images, thumbnail.webp and release.json. The workflow also restores the currently cataloged version during upgrades. Older previews expire, while GitHub release assets remain. The catalog uses the verified versioned URLs. Actions never build or execute template code.

## 5. Registry

The registry checks approved sites every 15 minutes and supports **Sync verified templates** on demand (enable Apply to write). It polls the small current.json marker and verifies new versions against public release assets, tag, manifest, index, thumbnail and every gallery frame. Invalid entries keep their previous values. Valid updates are serialized in a single commit. If a push conflicts, rerun. Registry reads use anonymous public endpoints, so allow for caching and API rate limits. Only add IDs once repositories are ready. Before the first release a missing Pages marker is expected. A missing marker after publication fails verification.

## Offline rehearsal

Run `node scripts/rehearse.cjs PROJECT RELEASE_DIRECTORY EMPTY_OUTPUT_DIRECTORY` with Node 20+, Git, Python 3 and unzip. It reads the clean local commit and real release files, stages Pages under the output directory and simulates public responses to test synchronization. No remote calls or changes to the real catalog. Inspect the staged files before enabling GitHub. This does not validate remote permissions or GitHub hosting.

## Release date

The scheduled sync copies GitHub's publication time into `publishedAt` after verifying the release. It can backfill an older listing once if all other fields match. Check the date and version together after sync. No new template ZIP or manual date entry is required.
