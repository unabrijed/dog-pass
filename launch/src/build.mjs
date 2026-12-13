import {build} from 'esbuild'
import {mkdir,readFile,readdir,writeFile,copyFile,link,unlink} from 'node:fs/promises'
import sharp from 'sharp'
import {soundtrack} from './sound.mjs'
import {length,rate,walkIn} from './motion.mjs'
import {lines} from './lines.mjs'

const read=path=>readFile(path,'utf8')
const info=JSON.parse(await read('build/art.json'))
const template=await read('src/index.html'),fonts=await read('build/fonts.css'),css=await read('src/film.css')
const text=template.replace(/<br\s*\/?>/g,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')
for(const copy of [lines[0][2],lines[1][2],info.reply]){
  if(!text.includes(copy))throw Error('Refresh the film typography for '+copy)
}
for(const copy of [info.question,info.reply]){
  if(!lines.some(([, ,caption])=>caption.includes(copy)))throw Error('Refresh narration for '+copy)
}
await soundtrack()
await build({stdin:{contents:"export {BufferGeometry, Float32BufferAttribute, Group, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Texture, Vector3, WebGLRenderer} from 'three'",resolveDir:process.cwd()},format:'iife',globalName:'THREE',target:'chrome120',bundle:true,
  outfile:'build/assets/three.min.js',minify:true,legalComments:'eof'})
await build({entryPoints:['src/film.mjs'],format:'iife',globalName:'DogPassFilm',target:'chrome120',bundle:true,
  outfile:'build/assets/film.js',minify:false,legalComments:'eof'})
await copyFile('node_modules/three/LICENSE','build/assets/three-LICENSE.txt')
await copyFile('node_modules/gsap/dist/gsap.min.js','build/assets/gsap.min.js')
const image=Buffer.alloc(256*256)
let seed=42
for(let i=0;i<image.length;i++){
  seed=(1664525*seed+1013904223)>>>0
  image[i]=145+(seed>>>26)
}
await sharp(image,{raw:{width:256,height:256,channels:1}}).png().toFile('build/assets/grain.png')
const files=await readdir('build/assets')
const resources=files.filter(f=>/-shell\.jpg$|-lcd\.png$|^(?:rail|thumb)\.png$/.test(f))
  .map(f=>`<img src="assets/${f}" data-asset="${f.split('.')[0]}" alt="">`).join('')
for(const [format,width,height] of [['landscape',1920,1080],['portrait',1080,1920]]){
  const dir='build/'+format
  await mkdir(dir+'/assets',{recursive:true})
  for(const file of files){
    const dest=dir+'/assets/'+file
    try{await unlink(dest)}catch(e){if(e.code!=='ENOENT')throw e}
    try{await link('build/assets/'+file,dest)}catch{await copyFile('build/assets/'+file,dest)}
  }
  const data={...info,format,width,height,resources,css,fonts,cellsX:width/6,cellsY:height/6,duration:length,rate,
    walkIn,walkW:width>height?196:116,walkH:width>height?110:206,
    sharedUrl:info.guideLink.replace('https://','')}
  const replace=text=>text.replace(/\{\{(\w+)\}\}/g,(_,key)=>data[key]??'')
  await writeFile(dir+'/index.html',replace(replace(template)))
  console.log(`Built ${dir}/index.html (${width}×${height}).`)
}
