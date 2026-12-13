import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&f.name!=='sw.js')
  .map(f=>f.parentPath.slice(4)+'/'+f.name)
const hash=createHash('sha256')
const source=readFileSync('scripts/service-worker.js','utf8')
for(const file of files)hash.update(readFileSync('dist'+file))
const version=hash.update(source).digest('hex').slice(0,12)
const offlineFiles=files.filter(p=>!/^\/(model|licenses|previews)\//.test(p)&&!(/\.(txt|xml|md)$/.test(p)))
writeFileSync('dist/sw.js','const cacheName="dp01-'+version+'", files='+JSON.stringify(offlineFiles)+';\n'+source)
