// Invoked only by the reusable workflow. Input never becomes shell source.
const { execFileSync: run } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { stage, read, allowed, newer, hash } = require('./stage.cjs')
const { get, inspect } = require('./sync.cjs')
const { GITHUB_REPOSITORY: repo, TAG: tag, RECORD_SHA256: expected, RUNNER_TEMP: tmp } = process.env
const id = allowed.find((key) => repo === 'AVstudio-Inc/' + key + '-template')
assert(id && /^v\d+\.\d+\.\d+$/.test(tag) && /^[a-f0-9]{64}$/.test(expected))
const gh = (...args) => run('gh', args, { maxBuffer: 300 * 1024 ** 2 })
const api = 'repos/' + repo
const assets = path.join(tmp, 'assets')
const site = path.join(tmp, 'site')
const source = path.join(tmp, 'source')
function findRelease() {
  const pages = JSON.parse(gh('api', '--paginate', '--slurp', api + '/releases?per_page=100'))
  const releases = pages.flat().filter((r) => r.tag_name === tag)
  assert(releases.length === 1 && !releases[0].prerelease, 'Expected one stable release or draft')
  return releases[0]
}
function download(r, dir) {
  fs.mkdirSync(dir)
  for (const name of ['release.json', 'preview.zip', 'thumbnail.webp', 'project.zip']) {
    const asset = r.assets.find((a) => a.name === name)
    assert(
      asset && asset.state === 'uploaded' && asset.size < 300 * 1024 ** 2,
      'Missing or oversized ' + name,
    )
    const bytes = gh(
      'api',
      '-H',
      'Accept: application/octet-stream',
      api + '/releases/assets/' + asset.id,
    )
    assert.equal(asset.digest, 'sha256:' + hash(bytes))
    fs.writeFileSync(path.join(dir, name), bytes)
  }
  return read(path.join(dir, 'release.json'))
}
function checkout(commit, dir) {
  assert(/^[0-9a-f]{40}$/.test(commit))
  run('git', ['init', '-q', dir])
  run('git', ['-C', dir, 'fetch', '-q', '--depth=1', 'https://github.com/' + repo + '.git', commit])
  run('git', ['-C', dir, 'checkout', '-q', '--detach', commit])
}
async function main() {
  const mode = process.argv[2]
  if (mode === 'verify') {
    for (let n = 0; n < 12; n++) {
      try {
        await inspect(id, null, get, tag.slice(1))
        return
      } catch (error) {
        if (n === 11) throw error
        await new Promise((done) => setTimeout(done, 15000))
      }
    }
  }
  const release = findRelease()
  const record = download(release, assets)
  assert.equal(hash(fs.readFileSync(path.join(assets, 'release.json'))), expected)
  const ref = JSON.parse(gh('api', api + '/git/matching-refs/tags/' + tag)).find(
    (r) => r.ref === 'refs/tags/' + tag,
  )
  if (ref) {
    const target =
      ref.object.type === 'tag'
        ? JSON.parse(gh('api', api + '/git/tags/' + ref.object.sha)).object
        : ref.object
    assert(target.type === 'commit' && target.sha === record.commit, 'Tag mismatch')
  } else
    assert(
      release.draft && release.target_commitish === record.commit,
      'Draft must target the reviewed SHA',
    )
  if (mode === 'publish') {
    assert.equal(String(release.id), process.env.RELEASE_ID)
    if (release.draft)
      gh(
        'api',
        '-X',
        'PATCH',
        api + '/releases/' + release.id,
        '-F',
        'draft=false',
        '-f',
        'make_latest=true',
      )
    return
  }
  assert.equal(mode, 'stage')
  const registry = JSON.parse(
    await get(
      'https://raw.githubusercontent.com/AVstudio-Inc/avstudio-templates/main/catalog-topics.json',
    ),
  )
  require('./catalog.cjs').checkCatalog(registry)
  const old = registry.templates.find((t) => t.id === id)
  if (old) {
    const current = JSON.parse(await get(old.previewUrl.replace(/v[0-9.]+\/$/, 'current.json')))
    assert(!newer(current.version, record.version), 'Refusing to roll back Pages')
    if (current.version === record.version) assert.equal(current.checks['release.json'], expected)
  }
  if (old && old.version !== record.version) {
    assert(newer(record.version, old.version), 'Refusing downgrade')
    const prior = JSON.parse(gh('api', api + '/releases/tags/v' + old.version))
    const dir = path.join(tmp, 'prior')
    const before = download(prior, dir)
    assert.equal(before.files['project.zip'].sha256, old.sha256)
    const prevSource = path.join(tmp, 'previous-source')
    checkout(before.commit, prevSource)
    const digest = hash(await get(old.previewUrl + 'release.json'))
    stage(prevSource, dir, site, repo, 'v' + old.version, digest, true)
  }
  checkout(record.commit, source)
  const entry = stage(source, assets, site, repo, tag, expected)
  if (old?.version === record.version) {
    if (old.publishedAt) entry.publishedAt = release.published_at
    assert.deepEqual(old, { ...entry, tags: old.tags })
    assert.equal(hash(await get(old.previewUrl + 'release.json')), expected)
  }
  fs.appendFileSync(process.env.GITHUB_OUTPUT, 'release_id=' + release.id + '\n')
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
