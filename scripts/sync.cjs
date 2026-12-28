// Read only public data. Never run code from a template.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { hash, merge, read, allowed, newer } = require('./stage.cjs')
const { fromRelease, checkCatalog } = require('./catalog.cjs')
const { validate } = require('./contract.cjs')
async function get(url) {
  // The runner shares the anonymous GitHub API quota. Never send auth to Pages or raw content.
  const headers = { 'User-Agent': 'AVstudio-catalog-sync' }
  if (process.env.GH_TOKEN && new URL(url).origin === 'https://api.github.com')
    headers.Authorization = 'Bearer ' + process.env.GH_TOKEN
  const response = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(30000) })
  if (!response.ok) {
    throw Object.assign(Error(url + ' returned ' + response.status), { status: response.status, url })
  }
  const chunks = []
  let total = 0
  for await (const chunk of response.body) {
    total += chunk.length
    assert(total <= 32 * 1024 * 1024, 'Oversized public response')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
async function topics(repo, load) {
  const { names } = JSON.parse(await load('https://api.github.com/repos/' + repo + '/topics'))
  assert(Array.isArray(names) && names.length <= 20 && names.every(
    name => typeof name === 'string' && /^[a-z0-9-]{1,50}$/.test(name)
  ), 'Invalid GitHub Topics response')
  return [...new Set(names)].filter(name => !['avstudio', 'avstudio-template'].includes(name)).sort()
}

async function inspect(id, previous, load = get, expected) {
  assert(allowed.includes(id))
  const repo = 'AVstudio-Inc/' + id + '-template'
  const root = 'https://avstudio-inc.github.io/' + id + '-template/'
  const { version, checks } = JSON.parse(await load(root + 'current.json'))
  assert(/^\d+\.\d+\.\d+$/.test(version))
  if (expected) assert.equal(version, expected)
  if (previous && !newer(version, previous.version)) {
    if (version !== previous.version) return previous
    if (previous.publishedAt) return { ...previous, tags: await topics(repo, load) }
  }
  const tag = 'v' + version
  const api = 'https://api.github.com/repos/' + repo
  const getFile = async (file) => {
    const bytes = await load(root + tag + '/' + file)
    assert.equal(hash(bytes), checks[file], file + ' mismatch')
    return bytes
  }
  const record = await getFile('release.json')
  const release = JSON.parse(record)
  validate(require('../schemas/v1/release.schema.json'), release)
  assert.equal(release.id, id)
  assert.equal(release.version, version)
  const published = JSON.parse(await load(api + '/releases/tags/' + tag))
  assert(!published.draft && !published.prerelease && published.tag_name === tag)
  const ref = JSON.parse(await load(api + '/git/ref/tags/' + tag))
  const target =
    ref.object.type === 'tag'
      ? JSON.parse(await load(api + '/git/tags/' + ref.object.sha)).object
      : ref.object
  assert.equal(target.type, 'commit')
  assert.equal(target.sha, release.commit)
  for (const [name, info] of Object.entries({
    ...release.files,
    'release.json': { sizeBytes: record.length, sha256: hash(record) },
  })) {
    const asset = published.assets.find((a) => a.name === name)
    assert(
      asset &&
        asset.state === 'uploaded' &&
        asset.size === info.sizeBytes &&
        asset.digest === 'sha256:' + info.sha256,
      'Invalid public asset ' + name,
    )
  }
  const author = JSON.parse(
    await load(
      'https://raw.githubusercontent.com/' + repo + '/' + release.commit + '/template.json',
    ),
  )
  // Historical release manifests included tags. Only GitHub Topics feed the catalog.
  delete author.tags
  const entry = fromRelease(author, release, await topics(repo, load))
  assert(Number.isFinite(Date.parse(published.published_at)), 'Missing release date')
  entry.publishedAt = published.published_at
  checkCatalog({schemaVersion: 2, templates: [entry]})
  assert.equal(hash(await getFile('thumbnail.webp')), release.files['thumbnail.webp'].sha256)
  assert((await getFile('index.html')).includes('data-av-template-preview'))
  const gallery = JSON.parse(await getFile('gallery.json'))
  const pages = [...new Set([author.coverPage, ...(author.galleryPages || [])])]
  assert(gallery.schemaVersion === 1 && Array.isArray(gallery.images))
  const screens = require('./screens.cjs').publishedScreens(author.screens, pages.length, gallery.images)
  assert.equal(gallery.images.filter((i) => i.primary && i.page === author.coverPage).length, screens.length ? 1 : 0)
  for (const [index, page] of pages.entries())
    for (const screen of screens) {
      const name = 'gallery/' + index + '-' + screen + '.webp'
      const image = gallery.images.find(
        (i) => i.page === page && i.screen === screen && i.src === name,
      )
      assert(image && (await getFile(name)).toString('ascii', 8, 12) === 'WEBP', 'Invalid ' + name)
    }
  return entry
}
async function sync(file, load = get) {
  let catalog = read(file)
  checkCatalog(catalog)
  const initial = catalog
  const errors = []
  for (const id of allowed) {
    try {
      const entry = await inspect(
        id,
        catalog.templates.find((t) => t.id === id),
        load,
      )
      catalog = merge(catalog, entry)
    } catch (e) {
      const marker = 'https://avstudio-inc.github.io/' + id + '-template/current.json'
      if (e.status === 404 && e.url === marker && !catalog.templates.some(t => t.id === id)) {
        try {
          const releases = JSON.parse(await load('https://api.github.com/repos/AVstudio-Inc/' + id + '-template/releases?per_page=1'))
          if (Array.isArray(releases) && releases.length === 0) {
            console.log(id + ': awaiting first release')
            continue
          }
        } catch (err) {
          errors.push(id + ': ' + err.message)
          continue
        }
      }
      errors.push(id + ': ' + e.message)
    }
  }
  if (initial !== catalog) {
    fs.writeFileSync(file + '.tmp', JSON.stringify(catalog, null, 2) + '\n')
    fs.renameSync(file + '.tmp', file)
  }
  return errors
}
// Older clients reject the entire catalog on encountering a single unfamiliar tag.
function legacyCatalog(catalog) {
  return { ...catalog, templates: catalog.templates.map(entry => ({ ...entry, tags: [] })) }
}
module.exports = { inspect, sync, get, topics, legacyCatalog }
if (require.main === module)
  sync('catalog-topics.json').then((errors) => {
    const legacy = legacyCatalog(read('catalog-topics.json'))
    checkCatalog(legacy)
    fs.writeFileSync('catalog-v2.json', JSON.stringify(legacy, null, 2) + '\n')
    if (errors.length) {
      console.error(errors.join('\n'))
      process.exitCode = 1
    }
  })
