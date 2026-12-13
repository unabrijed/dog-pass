import {build} from 'esbuild'
import {mkdir,readFile,readdir,writeFile,copyFile,link,unlink} from 'node:fs/promises'
import sharp from 'sharp'
import {soundtrack} from './sound.mjs'

const read=path=>readFile(path,'utf8')
const info=JSON.parse(await read('build/art.json'))
if(info.reply!=='The doorbell started it.')throw Error('Adjust the hero quote before building')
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
const edge=[]
for(let x=22;x<=1058;x+=14)edge.push(`${x/10.8}% ${(x%28===22?15:27)/19.2}%`)
for(let x=1058;x>=22;x-=14)edge.push(`${x/10.8}% ${(x%28===22?1893:1905)/19.2}%`)
const template=await read('src/index.html'),fonts=await read('build/fonts.css'),css=await read('src/film.css')
for(const [format,width,height] of [['landscape',1920,1080],['portrait',1080,1920]]){
  const dir='build/'+format
  await mkdir(dir+'/assets',{recursive:true})
  for(const file of files){
    const dest=dir+'/assets/'+file
    try{await unlink(dest)}catch(e){if(e.code!=='ENOENT')throw e}
    try{await link('build/assets/'+file,dest)}catch{await copyFile('build/assets/'+file,dest)}
  }
  const data={...info,format,width,height,resources,css,fonts,edge:edge.join(',')}
  const replace=text=>text.replace(/\{\{(\w+)\}\}/g,(_,key)=>data[key]??'')
  await writeFile(dir+'/index.html',replace(replace(template)))
  console.log(`Built ${dir}/index.html (${width}×${height}).`)
}
