const assert = require('node:assert/strict')
const {validate: verify} = require('./contract.cjs')
const compile = schema => value => {
  try {verify(schema,value); return true} catch {return false}
}
for (const name of ['template','catalog','release']) verify(require('../schemas/v1/'+name+'.schema.json'),require('../examples/v1/'+name+'.example.json'))
verify(require('../schemas/v1/catalog.schema.json'),require('../catalog.json'))
const schema = require('../schemas/v2/template.schema.json')
const catalog = require('../schemas/v2/catalog.schema.json')
const example = require('../examples/v2/template.example.json')
const listing = require('../examples/v2/catalog.example.json')
const validate = compile(schema)
const validateCatalog = compile(catalog)
for (const [key, rule] of Object.entries(catalog.properties.templates.items.properties)) {
  if (schema.properties[key]) assert.deepEqual(rule, schema.properties[key], key)
}
assert(validateCatalog(require('../catalog-v2.json')))
assert(verify(require('../schemas/v1/release.schema.json'), require('../examples/v1/release.example.json')))
function check(changes, accepted) {
  const input = {...example, ...changes}
  assert.equal(validate(input), accepted, JSON.stringify(changes))
  assert.equal(validateCatalog({...listing, templates: [{...listing.templates[0], ...changes}]}), accepted)
}
assert(!validate({...example,tags:[]}))
const acceptsTags = tags => validateCatalog({...listing,templates:[{...listing.templates[0],tags}]})
assert(acceptsTags(['user-interface','new-feature']))
assert(acceptsTags(Array.from({length:20},(_,i)=>'topic-'+i)))
for(const invalid of [['#test'],['a','a'],['a'.repeat(51)],Array.from({length:21},(_,i)=>'t'+i)])assert(!acceptsTags(invalid))
check({}, true)
check({name: 'a'.repeat(60), description: 'a'.repeat(200)}, true)
check({developer: {name:'Example', website:'https://example.org/team'}}, true)
for (const invalid of [
  {name:' '.repeat(3)}, {name:'a'.repeat(61)}, {description:'a'.repeat(201)},
  {category:'residental'},
  {developer:undefined}, {developer:{name:'Example'}},
  {developer:{name:' ',website:'https://example.org'}},
  ...['http://example.org','https://','https://name@example.org','javascript:alert(1)']
    .map(website => ({developer:{name:'Example',website}}))
]) check(invalid,false)
console.log('Contract examples, catalog, shared fields and boundary checks passed.')
const {checkCatalog,fromRelease}=require('./catalog.cjs')
checkCatalog(require('../catalog-v2.json'))
checkCatalog(require('../catalog-topics.json'))
const entry=fromRelease(example,require('../examples/v1/release.example.json'),listing.templates[0].tags)
assert(validateCatalog({schemaVersion:2,templates:[{...entry,publishedAt:'2026-12-27T12:39:29Z'}]}))
assert(!validateCatalog({schemaVersion:2,templates:[{...entry,publishedAt:'yesterday'}]}))
assert.deepEqual(entry,listing.templates[0])
assert.throws(()=>checkCatalog({...listing,templates:[entry,{...entry,name:'Duplicate'}]}))
for(const bad of [{repository:'AVstudio-Inc/other-template'},{downloadUrl:'https://example.invalid/other.zip'}])
  assert.throws(()=>checkCatalog({...listing,templates:[{...entry,...bad}]}))
const {matchesScreens,galleryScreens,publishedScreens}=require('./screens.cjs')
const supported=['phone','tablet','large']
for (const [input,expected] of [
  [supported,['tablet','phone']], [['phone','tablet'],['tablet','phone']],
  [['phone','large'],['phone']], [['tablet','large'],['tablet']],
  [['phone'],['phone']], [['tablet'],['tablet']], [['large'],[]],
  [[{width:1024,height:600}],['specific']]
]) assert.deepEqual(galleryScreens(input),expected)
assert.deepEqual(publishedScreens(supported,1,[{screen:'tablet'}]),['tablet'])
assert.deepEqual(publishedScreens(supported,1,supported.map(screen=>({screen}))),supported)
assert.throws(()=>publishedScreens(['phone'],1,[{screen:'large'}]))
const size={width:1280,height:752}
for(const screens of [['phone'],['tablet','large'],[size]])check({screens},true)
for(const screens of [[],['phone','phone'],['any'],['phone',size],[size,size],[{width:0,height:1}],[{width:1,height:2.1}],[{width:9000,height:1}]])check({screens},false)
assert(!matchesScreens(entry,{resolution:size}))
assert(matchesScreens({screens:[size]},{resolution:size}))
assert(!matchesScreens({screens:[size]},{resolution:{width:752,height:1280}}))
assert(!matchesScreens({screens:['phone']},{categories:['phone','large']}))
assert(matchesScreens(entry,{categories:['phone','large']}))
check({unknownField:true},false)
assert(matchesScreens(entry,{categories:['phone','tablet','large']}))
assert(!matchesScreens({},{categories:['phone']}))
