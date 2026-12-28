// Offline rehearsal with real ZIPs. Only the GitHub API and Pages are simulated.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { tmpdir } = require('node:os')
const { stage, merge, read, hash } = require('./stage.cjs')
const { inspect, sync } = require('./sync.cjs')
async function test(root, assets, output) {
  const record = fs.readFileSync(path.join(assets, 'release.json'))
  const release = JSON.parse(record)
  const repo = 'AVstudio-Inc/' + release.id + '-template',
    tag = 'v' + release.version
  const site = path.join(output, 'site'),
    catalog = path.join(output, 'catalog-v2.json')
  fs.mkdirSync(output, { recursive: true })
  assert(!fs.existsSync(site) && !fs.existsSync(catalog), 'Use an empty output folder')
  const entry = stage(root, assets, site, repo, tag, hash(record))
  const api = 'https://api.github.com/repos/' + repo
  const pages = entry.previewUrl.slice(0, -tag.length - 1)
  const mock = async (url) => {
    if (url === api + '/topics') return Buffer.from(JSON.stringify({names:['avstudio-template']}))
    for (const other of require('../approved.json')) {
      if (other === entry.id) continue
      if (url === 'https://avstudio-inc.github.io/' + other + '-template/current.json')
        throw Object.assign(Error('No release in fixture'), {status:404, url})
      if (url === 'https://api.github.com/repos/AVstudio-Inc/' + other + '-template/releases?per_page=1')
        return Buffer.from('[]')
    }
    if (url.startsWith(pages)) return fs.readFileSync(path.join(site, url.slice(pages.length)))
    if (url === api + '/git/ref/tags/' + tag)
      return Buffer.from(JSON.stringify({ object: { type: 'commit', sha: release.commit } }))
    if (url === api + '/releases/tags/' + tag)
      return Buffer.from(
        JSON.stringify({
          tag_name: tag,
          published_at: '2026-12-27T12:35:00Z',
          draft: false,
          prerelease: false,
          assets: [...Object.keys(release.files), 'release.json'].map((name) => {
            const bytes = fs.readFileSync(path.join(assets, name))
            return { name, state: 'uploaded', size: bytes.length, digest: 'sha256:' + hash(bytes) }
          }),
        }),
      )
    if (
      url ===
      'https://raw.githubusercontent.com/' + repo + '/' + release.commit + '/template.json'
    )
      return fs.readFileSync(path.join(root, 'template.json'))
    throw Error('Unexpected URL ' + url)
  }
  fs.writeFileSync(catalog, JSON.stringify({ schemaVersion: 2, templates: [] }))
  assert.deepEqual(await sync(catalog, mock), [])
  const first = read(catalog)
  assert.deepEqual(first.templates, [{...entry, publishedAt: '2026-12-27T12:35:00Z'}])
  fs.writeFileSync(catalog, JSON.stringify({schemaVersion: 2, templates: [entry]}))
  assert.deepEqual(await sync(catalog, mock), [])
  assert.deepEqual(read(catalog), first)
  assert.deepEqual(await sync(catalog, mock), [])
  assert.deepEqual(read(catalog), first)
  const newer = merge(first, {
    ...entry,
    version: '9999.1.0',
    previewUrl: pages + 'v9999.1.0/',
    thumbnailUrl: pages + 'v9999.1.0/thumbnail.webp',
    galleryUrl: pages + 'v9999.1.0/gallery.json',
    downloadUrl: entry.downloadUrl.replace('/' + tag + '/', '/v9999.1.0/'),
  })
  assert.equal(newer.templates.length, 1)
  assert.equal(merge(newer, entry), newer)
  assert.throws(() => merge(first, { ...entry, name: 'Changed' }))
  for (const file of [
    'release.json',
    'thumbnail.webp',
    'index.html',
    'gallery.json',
    ...read(path.join(site, tag, 'gallery.json')).images.map(i => i.src),
  ]) {
    await assert.rejects(
      inspect(entry.id, null, (url) =>
        url === entry.previewUrl + file ? Buffer.from('bad') : mock(url),
      ),
    )
  }
  await assert.rejects(
    inspect(entry.id, null, (url) => (url.includes('/git/ref/') ? Buffer.from('{}') : mock(url))),
  )
  assert.throws(() => stage(root, assets, site, repo, tag, '0'.repeat(64)))
  console.log('Offline publication checks passed:', output)
}
const [root, assets, out] = process.argv.slice(2)
test(root, assets, out || fs.mkdtempSync(path.join(tmpdir(), 'avstudio-publish-'))).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
