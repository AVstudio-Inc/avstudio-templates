const assert = require('node:assert/strict')
const {test} = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const {sync, legacyCatalog} = require('./sync.cjs')
const {merge, allowed} = require('./stage.cjs')

test('Topics refresh independently of release data and survive transient API failures', async t => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'topics-'))
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}))
  const file = path.join(dir,'catalog.json')
  const id = allowed[0]
  const initial = require('../catalog-topics.json').templates.find(item => item.id === id)
  fs.writeFileSync(file,JSON.stringify({schemaVersion:2,templates:[initial]}))
  const read = () => JSON.parse(fs.readFileSync(file)).templates[0]
  let names = ['avstudio-template','new-feature','avstudio','audio']
  async function load(url) {
    if (url.endsWith('/'+id+'-template/current.json')) return JSON.stringify({version:initial.version})
    if (url.endsWith('/'+id+'-template/topics')) return JSON.stringify({names})
    if (url.endsWith('/current.json')) throw Object.assign(Error('no release'),{status:404,url})
    if (url.endsWith('/releases?per_page=1')) return '[]'
    throw Error('Unexpected URL '+url)
  }
  assert.deepEqual(await sync(file,load),[])
  const updated = {...initial,tags:['audio','new-feature']}
  assert.deepEqual(read(),updated)
  assert.deepEqual(legacyCatalog({templates:[read()]}).templates[0].tags,[])
  assert.throws(()=>merge({schemaVersion:2,templates:[updated]},{...updated,name:'Modified'}))
  names = null
  assert.equal((await sync(file,load)).length,1)
  assert.deepEqual(read(),updated)
  names = []
  assert.deepEqual(await sync(file,load),[])
  assert.deepEqual(read(),{...initial,tags:[]})
})
