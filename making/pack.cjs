// Build a self-contained HTML edition without a bundler or any runtime dependencies.
const fs=require('node:fs'),path=require('node:path');
const src=file=>fs.readFileSync(path.join(__dirname,'../film',file),'utf8');
const base64=file=>fs.readFileSync(path.join(__dirname,'../film/assets',file)).toString('base64');
const pictures={};
for(const filename of fs.readdirSync(path.join(__dirname,'../film/assets'))){
  if(filename.endsWith('.webp'))pictures[filename.slice(0,-5)]='data:image/webp;base64,'+base64(filename);
}
const html=src('index.html').replace('<link rel="stylesheet" href="player.css">',()=>'<style>'+src('player.css')+'</style>')
  .replace('assets/score.mp3',()=>'data:audio/mpeg;base64,'+base64('score.mp3'))
  .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+(file==='atelier.js'?'window.embedded='+JSON.stringify(pictures)+';\n':'')+src(file)+'\n</script>');
fs.writeFileSync(path.join(__dirname,'../墨龙吟.html'),html);
