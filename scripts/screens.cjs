// Shared filter semantics for consumers of validated catalog entries.
function matchesScreens(entry, {categories=[], resolution, fullyAdaptive=false}={}) {
  const screens=entry.screens ?? []
  if (resolution) {
    const size=screens[0]
    return !categories.length && !fullyAdaptive && screens.length===1 &&
      !!size && typeof size==='object' && size.width===resolution.width && size.height===resolution.height
  }
  if (fullyAdaptive && !(entry.fullyAdaptive===true && ['phone','tablet','large'].every(s=>screens.includes(s)))) return false
  return categories.every(s=>screens.includes(s))
}
// Older releases include every screen. New releases capture only the preferred one.
function galleryScreens(screens, pageCount, imageCount) {
  const ids = screens.map(s => typeof s === 'string' ? s : 'specific')
  if (imageCount === pageCount) {
    return [ids.includes('tablet') ? 'tablet' : ids.includes('large') ? 'large' : ids[0]]
  }
  if (imageCount !== pageCount * ids.length) throw Error('Gallery count mismatch')
  return ids
}
module.exports={matchesScreens, galleryScreens}

if (require.main === module) {
  const {values} = require('node:util').parseArgs({options:{
    category:{type:'string',multiple:true,default:[]},
    'fully-adaptive':{type:'boolean'},
    resolution:{type:'string'},
    catalog:{type:'string',default:require('node:path').join(__dirname,'../catalog-v2.json')}
  }})
  const categories=values.category
  const fullyAdaptive=values['fully-adaptive']
  if (categories.some(c=>!['phone','tablet','large'].includes(c))) throw Error('Expected phone, tablet or large')
  let resolution
  if (values.resolution !== undefined) {
    const size=/^([1-9]\d*)[x×]([1-9]\d*)$/.exec(values.resolution)
    if (!size || categories.length || fullyAdaptive) throw Error('Use --resolution WIDTHxHEIGHT alone')
    resolution={width:Number(size[1]),height:Number(size[2])}
  }
  const catalog=JSON.parse(require('node:fs').readFileSync(values.catalog,'utf8'))
  require('./contract.cjs').validate(require('../schemas/v2/catalog.schema.json'), catalog)
  const templates=catalog.templates.filter(entry=>matchesScreens(entry,{categories,resolution,fullyAdaptive}))
  console.log(JSON.stringify({...catalog,templates},null,2))
}
