const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const read=name=>fs.readFileSync('site/'+name,'utf8');
const assets={};
for(const filename of fs.readdirSync('site/assets')){
  const mime={png:'image/png',jpg:'image/jpeg',mp3:'audio/mpeg'}[path.extname(filename).slice(1)];
  if(mime)assets[path.parse(filename).name]='data:'+mime+';base64,'+fs.readFileSync('site/assets/'+filename,'base64');
}
const html=read('index.html')
 .replace('<link rel="stylesheet" href="player.css">',()=>'<style>'+read('player.css')+'</style>')
 .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+(file==='planets.js'?'window.inlineAssets='+JSON.stringify(assets)+';\n':'')+read(file)+'\n</script>');
fs.writeFileSync('solar-odyssey.html',html);
