// Shared local and Actions staging. Nothing here writes to GitHub.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync: run } = require('node:child_process')
const { createHash } = require('node:crypto')
const assert = require('node:assert/strict')
const { fromRelease, checkCatalog } = require('./catalog.cjs')
const read = (file) => JSON.parse(fs.readFileSync(file))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const newer = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0
const allowed = require('../approved.json')
function stage(root, assets, site, repository, tag, expected, previous = false) {
  const listing = run('git', ['-C', root, 'ls-files', '-s', '-z'], {
    encoding: 'utf8',
    maxBuffer: 8 * 1024 ** 2,
  })
  assert(
    listing
      .split('\0')
      .filter(Boolean)
      .every((row) => /^100(644|755) /.test(row)),
    'Links and submodules not allowed',
  )
  const author = require('./catalog.cjs').readAuthor(path.join(root, 'template.json'), previous)
  const record = fs.readFileSync(path.join(assets, 'release.json'))
  assert.equal(hash(record), expected, 'Reviewed release.json changed')
  const release = JSON.parse(record)
  const entry = fromRelease(author, release)
  assert(allowed.includes(entry.id) && entry.repository === repository, 'Repository not approved')
  assert.equal(tag, 'v' + release.version)
  for (const [name, info] of Object.entries(release.files)) {
    const data = fs.readFileSync(path.join(assets, name))
    assert.equal(data.length, info.sizeBytes)
    assert.equal(hash(data), info.sha256)
  }
  const dest = path.join(site, tag)
  fs.mkdirSync(site, { recursive: true })
  // Validate archive paths before reading individual ZIP entries.
  run('python3', [path.join(__dirname, 'archive.py'), assets, dest, root])
  run(process.execPath, [path.join(__dirname, 'review.cjs'), root, assets, ...(previous ? ['--previous'] : [])], { stdio: 'inherit' })
  for (const name of ['release.json', 'thumbnail.webp'])
    fs.copyFileSync(path.join(assets, name), path.join(dest, name))
  const gallery = read(path.join(dest, 'gallery.json'))
  const files = [
    'index.html',
    'gallery.json',
    'thumbnail.webp',
    'release.json',
    ...gallery.images.map((i) => i.src),
  ]
  const checks = Object.fromEntries(
    files.map((file) => [file, hash(fs.readFileSync(path.join(dest, file)))]),
  )
  fs.writeFileSync(
    path.join(site, 'current.json'),
    JSON.stringify({ version: entry.version, checks }) + '\n',
  )
  return entry
}
function merge(catalog, entry) {
  checkCatalog(catalog)
  const previous = catalog.templates.find((t) => t.id === entry.id)
  if (previous && !newer(entry.version, previous.version)) {
    if (entry.version !== previous.version) return catalog
    // Only Topics and a previously missing publication date may change in place.
    const { publishedAt, tags, ...fields } = entry
    const { publishedAt: existing, tags: previousTags, ...prior } = previous
    assert.deepEqual(fields, prior, 'Published version changed')
    if (!publishedAt) return catalog
    if (existing) {
      assert.equal(publishedAt, existing, 'Published date changed')
      if (JSON.stringify(tags) === JSON.stringify(previousTags)) return catalog
    }
  }
  const templates = catalog.templates
    .filter((t) => t.id !== entry.id)
    .concat(entry)
    .sort((a, b) => a.id.localeCompare(b.id))
  const next = { schemaVersion: 2, templates }
  checkCatalog(next)
  return next
}
module.exports = { stage, merge, hash, read, allowed, newer }
if (require.main === module) stage(...process.argv.slice(2))
