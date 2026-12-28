const {validate} = require('./contract.cjs')
const schema = require('../schemas/v2/catalog.schema.json')
function checkCatalog(data) {
  validate(schema,data)
  const ids=new Set()
  for(const entry of data.templates){
    const {id,repository,version,downloadUrl,previewUrl,thumbnailUrl}=entry
    if(ids.has(id))throw Error('Duplicate template '+id)
    ids.add(id)
    if(repository!=='AVstudio-Inc/'+id+'-template')throw Error('Repository mismatch for '+id)
    const base='https://avstudio-inc.github.io/'+id+'-template/v'+version+'/'
    if(entry.galleryUrl!==undefined && entry.galleryUrl!==base+"gallery.json")throw Error("Gallery URL mismatch")
    if(previewUrl!==base||thumbnailUrl!==base+'thumbnail.webp'||downloadUrl!=='https://github.com/'+repository+'/releases/download/v'+version+'/project.zip')throw Error('Release URL mismatch for '+id)
  }
}
function fromRelease(author,release,tags=[]) {
  validate(require('../schemas/v2/template.schema.json'),author)
  validate(require('../schemas/v1/release.schema.json'),release)
  if(release.id!==author.id)throw Error('Template ID mismatch')
  const {id,name,description,category,developer,screens}=author
  const {version,extensionVersion}=release
  const repository='AVstudio-Inc/'+id+'-template'
  const previewUrl='https://avstudio-inc.github.io/'+id+'-template/v'+version+'/'
  const entry={id,name,description,category,tags,developer,screens,repository,version,minExtensionVersion:extensionVersion,previewUrl,galleryUrl:previewUrl+"gallery.json",thumbnailUrl:previewUrl+'thumbnail.webp',downloadUrl:'https://github.com/'+repository+'/releases/download/v'+version+'/project.zip',...release.files['project.zip']}
  checkCatalog({schemaVersion:2,templates:[entry]})
  return entry
}
// A previous deployment may contain retired boolean metadata. Never
// relax validation for a new release or change a published archive.
function readAuthor(file, previous) {
  const author=JSON.parse(require('node:fs').readFileSync(file,'utf8'))
  if (previous) {
    delete author.tags
    const fields=require('../schemas/v2/template.schema.json').properties
    for (const [key,value] of Object.entries(author))
      if (typeof value==='boolean' && !Object.hasOwn(fields,key)) delete author[key]
  }
  return author
}
module.exports={checkCatalog,fromRelease,readAuthor}
