// Shared filter semantics for consumers of validated catalog entries.
function matchesScreens(entry, {categories=[], resolution}={}) {
  const screens=entry.screens ?? []
  if (resolution) {
    const size=screens[0]
    return !categories.length && screens.length===1 &&
      !!size && typeof size==='object' && size.width===resolution.width && size.height===resolution.height
  }
  return categories.every(s=>screens.includes(s))
}
function galleryScreens(screens) {
  if (typeof screens[0] === 'object') return ['specific']
  return ['tablet', 'phone'].filter(id => screens.includes(id))
}
// Sync can encounter earlier releases with one preferred size or every size.
function publishedScreens(screens, pageCount, images) {
  const expected = galleryScreens(screens)
  const ids = screens.map(s => typeof s === 'string' ? s : 'specific')
  const legacy = ids.includes('tablet') ? 'tablet' : ids.includes('large') ? 'large' : ids[0]
  for (const sizes of [expected, [legacy], ids]) {
    if (images.length === pageCount * sizes.length && images.every(i => sizes.includes(i.screen))) return sizes
  }
  throw Error('Gallery count mismatch')
}
module.exports={matchesScreens, galleryScreens, publishedScreens}

if (require.main === module) {
  const {values} = require('node:util').parseArgs({options:{
    category:{type:'string',multiple:true,default:[]},
    resolution:{type:'string'},
    catalog:{type:'string',default:require('node:path').join(__dirname,'../catalog-topics.json')}
  }})
  const categories=values.category
  if (categories.some(c=>!['phone','tablet','large'].includes(c))) throw Error('Expected phone, tablet or large')
  let resolution
  if (values.resolution !== undefined) {
    const size=/^([1-9]\d*)[x×]([1-9]\d*)$/.exec(values.resolution)
    if (!size || categories.length) throw Error('Use --resolution WIDTHxHEIGHT alone')
    resolution={width:Number(size[1]),height:Number(size[2])}
  }
  const catalog=JSON.parse(require('node:fs').readFileSync(values.catalog,'utf8'))
  require('./contract.cjs').validate(require('../schemas/v2/catalog.schema.json'), catalog)
  const templates=catalog.templates.filter(entry=>matchesScreens(entry,{categories,resolution}))
  console.log(JSON.stringify({...catalog,templates},null,2))
}
