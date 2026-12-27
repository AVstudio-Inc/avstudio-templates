// Local inspection only. No remote operations or extraction.
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {createHash} = require('node:crypto')
const {validate} = require('./contract.cjs')
const json = file => JSON.parse(fs.readFileSync(file,'utf8'))
function check(condition, message) {
  if (!condition) throw Error(message)
}
function review(project, output, mode) {
  const previous = mode === '--previous'
  check(project, 'Usage: node scripts/review.cjs PROJECT [RELEASE_DIRECTORY]')
  const root = path.resolve(project)
  const git = (...args) => execFileSync('git',args,{cwd:root, encoding:'utf8'}).trim()
  const template = require('./catalog.cjs').readAuthor(path.join(root,'template.json'), previous)
  validate(require('../schemas/v2/template.schema.json'), template)
  const {id,name,description,developer,category,tags,coverPage} = template
  const site = new URL(developer.website)
  check(site.protocol === 'https:' && !site.username && !site.password, 'Invalid website')
  console.log(name, '\n'+description, '\n'+developer.name, site.href)
  console.log(category, tags.join(', '), '\nCover:', coverPage)
  console.log('Screens:', template.screens.map(s=>typeof s==='string'?s:s.width+' × '+s.height).join(', '))
  const remote = git('remote').split('\n').includes('origin') ? git('remote','get-url','origin') : ''
  if (remote) check(['git@github.com:','https://github.com/'].some(prefix =>
    remote.replace(/[.]git$/, '') === prefix+'AVstudio-Inc/'+id+'-template'), 'Unexpected origin for '+id)
  const files = git('ls-files','-z').split('\0')
  for (const file of ['template.json','README.md','LICENSE','THIRD_PARTY_NOTICES.md',
    'AVstudio UI/avstudio.config','AVstudio UI/'+coverPage]) {
    check(files.includes(file) && fs.lstatSync(path.join(root,file)).isFile(), 'Missing tracked file: '+file)
  }
  const head = git('rev-parse','HEAD')
  const changes = git('status','--porcelain')
  console.log('Target: AVstudio-Inc/'+id+'-template', '\nHEAD:',head, '\nChanges:',changes || 'none')
  if (!output) {
    console.log('Manifest OK. Release not checked. Publication pending review.')
    return
  }
  check(!changes,'Commit the reviewed changes locally and rebuild before release review.')
  const dir = path.resolve(output)
  const release = json(path.join(dir,'release.json'))
  validate(require('../schemas/v1/release.schema.json'),release)
  check(release.id === id && release.commit === head,'Release does not match this checkout')
  const entry = require('./catalog.cjs').fromRelease(template, release)
  console.log('Version:',release.version,'Minimum AVstudio:',entry.minExtensionVersion)
  for (const [file,info] of Object.entries(release.files)) {
    const full = path.join(dir,file)
    const stat = fs.lstatSync(full)
    check(stat.isFile() && stat.size === info.sizeBytes, 'Size mismatch: '+file)
    const bytes = fs.readFileSync(full)
    const hash = createHash('sha256').update(bytes).digest('hex')
    check(hash === info.sha256,'Checksum mismatch: '+file)
    console.log(file,stat.size,'bytes',hash)
    if (file.endsWith('.zip')) {
      const entries = execFileSync('unzip',['-Z1',full],{encoding:'utf8'}).trimEnd().split('\n')
      const required = file==='preview.zip' ? ['index.html','app.js','data/projectConfig.js','data/pages.js'] :
        ['AVstudio UI/avstudio.config','AVstudio UI/'+coverPage,'README.md','LICENSE','THIRD_PARTY_NOTICES.md']
      for (const item of required) check(entries.includes(item),'Missing '+item+' in '+file)
      check(new Set(entries).size === entries.length,'Duplicate entries in '+file)
      for (const item of entries) {
        check(!/^(?:\/|[A-Za-z]:)|\\|(?:^|\/)(?:[.][.]?|[.]git|[.]github|[.]agents|[.]vscode|[.]DS_Store|node_modules)(?:\/|$)/.test(item),'Unexpected path: '+item)
        check(!item.endsWith('.env') || item.endsWith('.example.env'),'Local environment: '+item)
      }
      const text = name => execFileSync('unzip',['-p',full,name],{encoding:'utf8',maxBuffer:16*1024*1024})
      if (file==='project.zip') {
        for (const item of required) check(text(item).trim(), 'Empty '+item)
        const config=JSON.parse(text('AVstudio UI/avstudio.config'))
        check(entries.includes('AVstudio UI/'+config.startPage),'Missing startup page')
        check(Object.keys(JSON.parse(text('AVstudio UI/'+coverPage))).length,'Empty cover')
        const included=files.filter(f=>f.startsWith('AVstudio UI/')||['README.md','LICENSE','THIRD_PARTY_NOTICES.md'].includes(f))
        check(included.every(f=>entries.includes(f)) && entries.every(f=>f.endsWith('/')||included.includes(f)), 'Project contents differ from the committed file list')
      } else {
        const gallery=JSON.parse(text('gallery.json'))
        const pages=[...new Set([coverPage,...(template.galleryPages||[])])]
        const {galleryScreens, publishedScreens}=require('./screens.cjs')
        const screens=previous ? publishedScreens(template.screens,pages.length,gallery.images) : galleryScreens(template.screens)
        check(gallery.schemaVersion===1 && gallery.images.length===pages.length*screens.length,'Gallery count mismatch')
        check(gallery.images.filter(i=>i.primary).length===(screens.length ? 1 : 0),'Unexpected primary image count')
        for (const [index,page] of pages.entries()) for(const screen of screens){
          const src='gallery/'+index+'-'+screen+'.webp'
          const image=gallery.images.find(i=>i.page===page && i.screen===screen && i.src===src)
          check(image && entries.includes(src),'Missing gallery frame '+src)
          const size=({phone:[390,844],tablet:[1280,752],large:[1920,1080]})[screen] || [template.screens[0].width,template.screens[0].height]
          check((image.width===size[0] && image.height===size[1]) || (previous && screen==='large' && image.width===1280 && image.height===720),'Incorrect dimensions '+src)
          if(image.primary) check(page===coverPage,'Incorrect cover page')
        }
        console.log(gallery.images.length,'gallery images')
        check(text('index.html').includes('data-av-template-preview') && !entries.includes('avstudio-meta.md'), 'Expected a public preview build')
      }
      console.log(entries.length,'entries')
    } else {
      check(bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP','Invalid WebP header')
      check(bytes.readUInt32LE(4)+8===bytes.length,'Invalid WebP length')
      const format=bytes.toString('ascii',12,16)
      const dimensions=format==='VP8X' ? [bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1] :
        format==='VP8 ' ? [bytes.readUInt16LE(26)&16383,bytes.readUInt16LE(28)&16383] : []
      check(dimensions[0]===640 && dimensions[1]===376,'Expected a 640 x 376 WebP cover')
    }
  }
  console.log('File checks passed. Inspect the production preview and cover manually. Nothing uploaded.')
}
try { review(...process.argv.slice(2)) } catch (error) {
  console.error('Review blocked:',error.message)
  process.exitCode = 1
}
