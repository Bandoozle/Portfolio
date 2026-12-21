(()=>{
 'use strict';
 // Only these discrete art directions and a seed can travel in a postcard URL.
 const fields={
   scene:['mountains','city','forest','coast','desert','harbour'],
   light:['morning','day','sunset','night'],
   tint:['natural','orange','purple','pink','blue','green','gold','red','mono'],
   weather:['clear','rain','snow','mist'],
   speed:['slow','normal','fast'],
   sky:['plain','stars','aurora'],
   transit:['none','train','sailboat','birds'],
   place:['','Vancouver','Jakarta','Tokyo','New York','Bali','Paris','Whistler','Seoul','London','Singapore','Seattle','Kyoto','Toronto','Hong Kong','San Francisco','Banff','Iceland','Indonesia','Canada','Alps','Hawaii','Dubai','Sydney','Osaka','Rome','Shanghai']
 };
 const towns=[
   /vancouver|burnaby|british columbia|stanley park/i,/jakarta/i,/tokyo|shibuya/i,/new york|manhattan|nyc/i,
   /bali\b/i,/paris/i,/whistler/i,/seoul/i,/london/i,/singapore/i,/seattle/i,/kyoto/i,/toronto/i,/hong kong/i,
   /san francisco/i,/banff/i,/iceland/i,/indonesia/i,/canada/i,/alps/i,/hawaii/i,/dubai/i,/sydney/i,/osaka/i,/rome/i,/shanghai/i
 ];
 const encode=spec=>spec.seed.toString(36)+'-'+Object.entries(fields).map(([k,vs])=>vs.indexOf(spec[k]).toString(36)).join('');
 function decode(str){
   const m=/^([0-9a-z]{1,7})-([0-9a-z]{8})$/.exec(str);
   if(!m)return;
   const spec={seed:parseInt(m[1],36)>>>0};
   for(const [i,k] of Object.keys(fields).entries()){
     const x=fields[k][parseInt(m[2][i],36)];if(x===undefined)return;
     spec[k]=x;
   }
   if(encode(spec)===str)return spec;
 }
 function hash(s){
   let h=2166136261;
   for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);
   return h>>>0;
 }
 function random(seed){
   return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 }
 function plan(text,prev,ai={}){
   const s=text.toLowerCase().trim(),seed=prev?.seed??hash(s),rand=random(seed);
   const pick=a=>a[Math.floor(rand()*a.length)];
   const place=fields.place[towns.findIndex(r=>r.test(s))+1];
   const d=prev?{...prev}:{seed,place:'',scene:pick(['mountains','city','coast','forest','harbour']),
     light:pick(['morning','night','sunset']),tint:'natural',weather:'clear',sky:'plain',transit:'none',speed:'normal'};
   for(const [k,vs] of Object.entries(fields))if(vs.includes(ai?.[k]))d[k]=ai[k];
   if(place){
     d.place=place;
     d.scene=/Vancouver|Hong Kong|Sydney|Toronto|Seattle|San Francisco/.test(place)?'harbour':
       /Whistler|Banff|Alps|Iceland|Canada/.test(place)?'mountains':/Hawaii|Bali|Indonesia/.test(place)?'coast':'city';
   }
   if(/\b(mountain\w*|alpine|hills?|peaks?|valley|lake\w*|glacier\w*|volcano|summit|fuji)\b/.test(s))d.scene='mountains';
   else if(/forest|woodland|pine tree|camping|woods|jungle|evergreen/.test(s))d.scene='forest';
   else if(/desert|sahara|dunes?|canyon|mars\b/.test(s))d.scene='desert';
   else if(/\b(ocean|beach|island|sea|seaside|seascape|coast\w*|waves?|surfing|tropical)\b/.test(s))d.scene='coast';
   else if(/harbou?r|marina|port city|ferry|waterfront|bay\b/.test(s))d.scene='harbour';
   else if(/city|rooftop|urban|town|downtown|buildings|traffic|street|skyline|metropolis/.test(s))d.scene='city';
   if(/another|remix|different|shuffle|new version|variation/.test(s))d.seed=hash(s+seed);
   if(/lonely|missing|miss you|heartbr|sad|melanchol|moody|homesick|nostalg/.test(s)){
     d.light='night';d.weather='rain';d.speed='slow';
   }
   if(/romantic|love|blush|dream|soft|cotton candy/.test(s)){d.tint='pink';d.light='sunset'}
   if(/wild|party|electric|cyberpunk|neon/.test(s)){d.tint='purple';d.light='night';d.speed='fast'}
   if(/bright|happ|joy|cheerful|summer/.test(s)){d.weather='clear';d.light='day'}
   if(/calm|peace|relax|sleep|quiet|lo.?fi|gentle|stillness|chill|slow|slower|laz|serene/.test(s))d.speed='slow';
   if(/rush|speed up|quick|faster|fast\b|busy|lively|energetic|motion blur/.test(s))d.speed='fast';
   if(/normal speed|normal pace/.test(s))d.speed='normal';
   if(/\brain|drizzl|pouring|wet|storm|monsoon|thunder/.test(s))d.weather='rain';
   if(/snow|blizzard|winter|frost|christmas/.test(s))d.weather='snow';
   if(/mist|fog|hazy|cloudy/.test(s))d.weather='mist';
   if(/clear|sunny|dry|summer|(?:stop|no|less|without|remove|lose|end)(?: the)? (rain|snow|storm|mist|fog)/.test(s))d.weather='clear';
   if(/\bstars?\b|meteor|galaxy|space|cosmic|constellation/.test(s)){d.sky='stars';d.light='night'}
   if(/northern lights|aurora|borealis/.test(s)){d.sky='aurora';d.light='night'}
   if(/(?:stop|no|without|remove|lose)(?: the)? (stars?|aurora|northern lights)/.test(s))d.sky='plain';
   if(/\b(day|daylight|daytime|noon|midday|afternoon|sunshine|sunny|brighter|daybreak)\b|bring back the sun/.test(s))d.light='day';
   else if(/sunrise|dawn|morning|breakfast|first light|\d\s?am/.test(s))d.light='morning';
   else if(/sunset|dusk|golden hour|sundown|evening|twilight/.test(s))d.light='sunset';
   else if(/midnight|night|nocturn|moon|darker|after dark|blue hour|\d\s?pm/.test(s))d.light='night';
   if(d.light!=='night')d.sky='plain';
   if(/\bred\b|crimson/.test(s))d.tint='red';
   if(/warm|orange|fire|tangerine|peach/.test(s))d.tint='orange';
   if(/green|mint|emerald|teal/.test(s))d.tint='green';
   if(/blue|cool|aqua|turquoise|cyan|indigo/.test(s))d.tint='blue';
   if(/purple|lilac|lavender|violet|magenta/.test(s))d.tint='purple';
   if(/rose|pink|sakura|coral/.test(s))d.tint='pink';
   if(/yellow|golden|gold\b|amber/.test(s))d.tint='gold';
   if(/monochrome|gr[ae]y|black and white|black & white/.test(s))d.tint='mono';
   if(/natural|reset color|original color/.test(s))d.tint='natural';
   if(/\btrains?\b|commute|tram|rail|subway|shinkansen|metro\b/.test(s))d.transit='train';
   else if(/boat|sail|ship|yacht/.test(s))d.transit='sailboat';
   else if(/birds?|seagulls?|flock|swallows?|gulls?/.test(s))d.transit='birds';
   if(/(?:stop|no|without|remove|lose)(?: the)? (birds?|flock|train|boat|sailboat|tram)/.test(s))d.transit='none';
   if(!prev&&d.transit==='none'&&!/\b(no|without)\b/.test(s)){
     if(d.scene==='city')d.transit='train';
     else if(d.scene==='coast'||d.scene==='harbour')d.transit='sailboat';
     else if(d.light!=='night')d.transit='birds';
   }
   if(d.transit==='sailboat'&&d.scene==='desert')d.scene='coast';
   if(!prev&&d.sky==='aurora'&&!place&&!/city|forest|coast|desert|ocean/.test(s))d.scene='mountains';
   return d;
 }
 // Local models interpret metaphors and context. They can return only palette/scene choices.
 async function direct(text,previous,signal){
   if(!window.LanguageModel?.availability||await LanguageModel.availability()!=='available'||signal.aborted)return {};
   const model=await LanguageModel.create({signal});
   if(signal.aborted){model.destroy();return {}}
   const stop=()=>model.destroy();
   signal.addEventListener('abort',stop,{once:true});
   try{
     const opts={...fields};delete opts.place;
     const instruction='Art direct a landscape postcard. Translate places and emotional cues into visual choices. Output only one flat JSON object with values chosen from '+JSON.stringify(opts)+'. '+
       (previous?'Editing a scene, return only requested changes. Current settings '+JSON.stringify(previous):'Select settings for a new scene.')+' User description '+JSON.stringify(text);
     const raw=await model.prompt(instruction,{signal});
     return JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
   }finally{signal.removeEventListener('abort',stop);if(!signal.aborted)stop()}
 }
 window.Postcards={encode,decode,plan,random,direct,fields};
})();
