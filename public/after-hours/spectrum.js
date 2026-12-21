// Each stop pairs a bright crest and a deep edge for light and dark mode.
// The browser fades two static gradients. Only the hidden layer ever changes hue.
(()=>{
 const colors=[
   ['16bffb','1044eb','0a70e0','061c86'], // Pacific
   ['a991ff','592cdd','8b4eea','361192'],
   ['f68ded','ad239a','b832bb','580962'],
   ['ff90ba','d21f53','cd2959','710f32'],
   ['ffbb63','db3b1c','d05c21','701611'], // Tangerine
   ['ffdf61','bc5a00','dd8819','874307'],
   ['c6e961','518313','83ac23','32500c'],
   ['5ae8a3','00794e','15ac62','015538'],
   ['3edfcf','007581','04988c','03455a'],
   ['40cfff','0064c9','048fdc','064588']
 ];
 function field(i,night){
   const [a,b,c,d]=colors[(i+colors.length)%colors.length];
   const hi='#'+(night?c:a),lo='#'+(night?d:b);
   const mid='color-mix(in srgb,'+lo+' 72%,'+hi+')';
   const crest=night?hi+' 34%,'+hi+'b2 54%,'+hi+'50 73%,'+hi+'16 89%,'+hi+'00 105%':hi+' 52%,'+hi+'f0 67%,'+hi+'9c 79%,'+hi+'40 89%,'+hi+'00 103%';
   return '--crest:'+crest+';--base:'+lo+','+lo+'ba 11%,'+lo+'00 34%;--core:'+lo+' 19%,'+mid+' 39%,'+lo+'70 55%,'+lo+'00 78%;';
 }
 let css='';
 for(const night of [false,true])for(const warm of [false,true]){
   const id='spectrum'+Number(night)+Number(warm),offset=warm?4:0,dir=warm?-1:1;
   // Swap discrete stops under the opaque layer. At the opposite
   // midpoint the transparent overlay picks up the next accent.
   let fore='',back='';
   for(let i=0;i<10;i+=2){
     const t=i*10,stop=k=>field(offset+k*dir,night);
     back+=t+'%,'+(t+9.99)+'%{'+stop(i)+'}'+(t+10)+'%,'+(t+19.99)+'%{'+stop(i+2)+'}';
     fore+=t+'%{opacity:0;'+stop(i+1)+'}'+(t+10)+'%{opacity:1;'+stop(i+1)+'}'+(t+19.99)+'%{opacity:0;'+stop(i+1)+'}';
   }
   back+='100%{'+field(offset,night)+'}';
   fore+='100%{opacity:0;'+field(offset+dir,night)+'}';
   css+='@keyframes '+id+'A{'+back+'}@keyframes '+id+'B{'+fore+'}';
   css+=(warm?'.prompt-space':'.desktop-shell')+' > '+(night?'.night-glow':'.day-glow')+'{--travel:'+id+'A 38s linear infinite;--alternate:'+id+'B 38s ease-in-out infinite}';
 }
 const sheet=document.createElement('style');sheet.textContent=css;document.head.append(sheet);
})();
