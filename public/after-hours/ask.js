(() => {
  'use strict';
  // Facts and images come from Marco's public portfolio. Only approved answers
  // and URLs can be displayed, regardless of how a question is classified.
  const projects = {
    jobshield: {
      title: 'JobShield', caption: 'Spot suspicious job posts',
      match: /\b(job ?shield|job scams?|job (listings?|postings?)|fraud|salary anomal\w*|chrome extension)\b/,
      story: 'JobShield checks a job posting for unusual pay, repeated listings and other signs of fraud. It shows what looks suspicious so you can decide whether to apply.',
      role: 'I built the Chrome extension, the web app and the model API. The extension only checks a posting when you ask it to. I also built a way to compare several listings and look back at past checks.',
      stack: 'Next.js, FastAPI, Python, scikit-learn and XGBoost. I used SQLite and PostgreSQL for review history.'
    },
    gitwrapped: {
      title: 'GitWrapped', caption: 'GitHub repos as carousels',
      match: /\b(git ?wrapped|github wrapped|carousels?|repo card\w*)\b/,
      story: 'GitWrapped turns a GitHub repository into four editable slides. Pick a project, adjust the story and share a link or export the slides as PNGs.',
      role: 'I built the flow from GitHub sign-in to the carousel editor and publishing. Drafts stay on your device. Once you share a carousel, only the owner can update it.',
      stack: 'Next.js and TypeScript, with Auth.js for GitHub sign-in and Vercel Blob for published carousels.'
    },
    bargai: {
      title: 'BargAI', caption: 'Live meeting notes',
      match: /\b(barg ?ai|meetings?|captions?|meeting notes|gemini)\b/,
      story: 'BargAI turns live meeting captions into a short summary and follow-up points while the conversation is still happening.',
      role: 'I built the caption capture in Python, added an overlay in JavaScript and connected Gemini to it. The time between a caption and an insight was under three seconds.',
      stack: 'Python, Selenium, JavaScript and the Gemini API.'
    },
    speak: {
      title: 'SpeakEasy', caption: 'Real-time sign language',
      match: /\b(speak ?easy|sign language|hand gestures?|gesture recognition|mediapipe)\b/,
      story: 'SpeakEasy takes hand gestures from a camera feed and displays sign language predictions in real time. The model runs in under 100 milliseconds.',
      role: 'I connected the gesture model to a React interface and built the FastAPI backend. I cut API response time by 35% and deployed the app on Vercel and Render.',
      stack: 'React, FastAPI, MediaPipe and TensorFlow, deployed on Vercel and Render.'
    },
    planner: {
      title: 'Planner Buddy', caption: 'Collaborative task boards',
      match: /\b(planner ?buddy|planner|tasks?|task boards?|convex)\b/,
      story: 'Planner Buddy is a shared task board. Teammates can drag a task to a new status, set reminders and see changes as they happen.',
      role: 'I built the drag-and-drop interactions and reusable task components, wired up real-time syncing and added checks to keep everyone’s board consistent.',
      stack: 'React, Convex and Node.js.'
    },
    blueprint: {
      title: 'SFU Blueprint', caption: 'Websites for nonprofits',
      match: /\b(blue ?print|non ?profits?|volunteer\w*)\b/,
      story: 'At SFU Blueprint I worked with designers and developers on nonprofit websites. We turned Figma screens into responsive layouts that the whole team could use.',
      role: 'I built React components and refactored shared layouts. Working with other developers on the same screens taught me how much a consistent design system helps.',
      stack: 'React, Vite, Tailwind CSS, Git and Figma.'
    },
    herd: {
      title: 'Herd', caption: 'Album reviews and discovery',
      match: /\b(herd|music reviews?|albums?|music app)\b/,
      story: 'Herd is a music review platform where you can rate albums, follow other listeners and find your next record through their reviews. It’s a work in progress.',
      role: 'I’m designing the database, building the REST API and working on the React interface for reviewing and discovering music.',
      stack: 'React and TypeScript, with Node.js and PostgreSQL.'
    },
    four: {
      title: 'FOUR Clothing', caption: 'A store for my clothing brand',
      match: /\b(four clothing|clothing|fashion|e ?commerce|storefront|co ?found\w*|online store)\b|^four$/,
      story: 'I co-founded FOUR Clothing and built the online store. It brings product pages and seasonal campaigns together in one storefront.',
      role: 'I built the shopping experience, improved page performance by 25% and added analytics to see where shoppers left the purchase flow.',
      stack: 'Next.js, TypeScript and Tailwind CSS.'
    },
    drone: {
      title: 'UAV Pathfinding', caption: 'Coordinating simulated drones',
      match: /\b(drones?|uavs?|path ?finding|gazebo|mapf|ros 2|robotics)\b/,
      story: 'I used simulations to study how several drones can share a space without colliding. I compared how different path planners behaved as the scene got busier.',
      role: 'I built the simulated environments, varied the number of drones and obstacles and compared three planning approaches across the same scenes.',
      stack: 'Python, ROS 2 and Gazebo.'
    },
    care: {
      title: 'CareConnect', caption: 'Mood tracking over time',
      match: /\b(care ?connect|mood\w*|firebase)\b/,
      story: 'CareConnect lets you log your mood across devices and see patterns over time on a personal dashboard.',
      role: 'I built the logging and syncing features in Firebase and worked with the team on React charts that turn individual entries into a longer view.',
      stack: 'React and Firebase.'
    },
    brain: {
      title: 'Brain Tumor Segmentation', caption: '3D medical imaging',
      match: /\b(brain\w*|mri\w*|tumou?rs?|segmentation|medical imaging)\b/,
      story: 'This research project explored how to outline tumor regions in 3D MRI scans. I worked on the model and the tools for comparing experiments.',
      role: 'I worked on the 3D model, automated data preparation and added experiment tracking. The changes reduced failed training runs by 30%.',
      stack: 'Python, PyTorch, NumPy and Pandas.'
    },
    classifier: {
      title: 'Image Classification', caption: 'Monkeypox and HFMD',
      match: /\b(classification|classifier|monkeypox|mpox|hfmd)\b/,
      story: 'My Monkeypox and HFMD project explored how image classification models distinguish visual patterns in medical images.',
      role: 'I worked on the classification software and tools for comparing model experiments.',
      stack: 'Python, TensorFlow and PyTorch.'
    }
  };
  const ids = Object.keys(projects);
  const questions = {
    about: 'Who’s Marco?', work: 'Where do you work?', projects: 'What have you built?',
    stack: 'What’s your tech stack?', school: 'Where did you study?', contact: 'How can I reach you?',
    roles: 'What roles interest you?', location: 'Where are you based?', all: 'Show all 12 projects',
    ai: 'Show me your AI projects', web: 'Show me your web projects', strengths: 'What’s your strongest skill?',
    design: 'How do you approach design?', realtime: 'Any real-time projects?', code: 'Where can I find your code?',
    tools: 'What tools did you use?', role: 'What did you build?', more: 'Tell me more', playground: 'What else can I try here?'
  };
  const links = {
    profile: ['About me', workURL+'#about','user'],
    job: ['Experience', workURL+'#experience','case'],
    gallery: ['Portfolio', workURL+'#projects','folder'],
    email: ['Email me','mailto:smarcoareliano@gmail.com','letter'],
    linkedin: ['LinkedIn','https://www.linkedin.com/in/marcosuteja/','linkedin'],
    github: ['GitHub','https://github.com/Bandoozle','github']
  };
  const faq = {
    about: {
      body: 'I’m Marco Suteja, a full-stack developer based in Vancouver. I studied computer science at Simon Fraser University. I like building useful products, from the model behind a feature to the way it feels on screen.',
      links: ['profile'], next: ['work','projects','stack']
    },
    work: {
      body: 'I work at Kosick Communications as a full-stack developer. I build dashboards, reporting, messaging and sign-in tools for dealers and administrators. I take features from the first business requirement through to release.',
      links: ['job'], next: ['stack','blueprint','projects']
    },
    stack: {
      body: 'I use TypeScript and React for interfaces, FastAPI or Node.js for APIs, and Python with PyTorch for machine learning. For data I’ve used PostgreSQL, Firebase and Convex. I deploy with Docker and Vercel.',
      next: ['web','ai','strengths']
    },
    strengths: {
      body: 'My strongest area is connecting machine learning to a product people can use. For example, on SpeakEasy I connected the hand gesture model to a FastAPI backend and a live React interface.',
      cards: ['speak','jobshield'], next: ['stack','work']
    },
    school: {
      body: 'I graduated from Simon Fraser University with a degree in computer science. Through SFU Blueprint I also got to work with a team shipping websites for nonprofits.',
      next: ['blueprint','drone','work']
    },
    location: {
      body: 'I’m based in Vancouver, British Columbia, Canada. I’m open to remote work and relocation.',
      next: ['work','contact','school']
    },
    contact: {
      body: 'LinkedIn is the fastest way to reach me. You can also email me at smarcoareliano@gmail.com.',
      links: ['linkedin','email','github'], next: ['roles','projects']
    },
    roles: {
      body: 'I’m interested in full-stack products, applied machine learning, real-time systems and engineering work close to research. For my current availability, reach me on LinkedIn or by email.',
      links: ['linkedin','email'], next: ['work','strengths']
    },
    code: {
      body: 'You can find my public code on GitHub under Bandoozle. My portfolio has the background and my contributions for each project.',
      links: ['github','gallery'], next: ['projects','stack']
    },
    design: {
      body: 'I start with what someone needs to do, then refine the details of the interaction. At SFU Blueprint that meant translating Figma designs into responsive components that other developers could reuse.',
      cards: ['blueprint','four'], next: ['web','stack']
    },
    projects: {
      body: 'Here are three projects to start with. Pick one to see what I built and how it works.',
      cards: ['jobshield','gitwrapped','speak'], next: ['all','ai','web']
    },
    all: {
      body: 'These are the 12 projects in my portfolio. Select any one to explore it.',
      cards: ids, links: ['gallery'], next: ['work','contact']
    },
    ai: {
      body: 'I’ve worked on fraud detection, meeting summaries, sign language recognition and medical imaging. Which project are you curious about?',
      cards: ['jobshield','bargai','speak','brain','classifier'], next: ['stack','all']
    },
    web: {
      body: 'My web projects range from collaborative apps to a storefront for a brand I co-founded.',
      cards: ['gitwrapped','planner','herd','four','care','blueprint'], next: ['stack','all']
    },
    realtime: {
      body: 'These projects handle live inputs, from meeting captions and hand gestures to shared task updates.',
      cards: ['speak','bargai','planner'], next: ['all','stack']
    },
    playground: {
      body: 'Play chess against the computer or a friend, solve a Sudoku or try Brick Breaker. You can also turn a prompt into an animated postcard in Photos. I’ve kept my earlier experiments here too.',
      tabs: [['chess','Chess'],['sudoku','Sudoku'],['breaker','Brick Breaker'],['postcards','Postcards'],['motion','Motion lab'],['beats','Beat maker'],['cube','Puzzle cube']], next: ['about','projects']
    },
    unknown: {
      body: 'I don’t have that detail in my portfolio. I can tell you about my work, a project or the tools I use. You can also ask me directly.',
      links: ['email'], next: ['about','work','projects']
    }
  };


  const normalize = text => text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const byLabel = new Map(Object.entries(questions).map(([key,text])=>[normalize(text),key]));
  function matchQuestion(question,previous) {
    const text = normalize(question);
    const current = previous?.project;
    const topic = byLabel.get(text);
    if (/\b(weather|forecast|news|temperature)\b/.test(text)) return null;
    const named = ids.find(key=>projects[key].match.test(text));
    if (/\b(how (can|do) (i|we) (contact|reach|hire)|linkedin|e ?mail|contact|reach (you|out|marco|him)|get in touch|connect with|message you|talk to|socials?)\b/.test(text)) return {topic:'contact'};
    if (/\b(github|source code|repos?|repository|repositories|open source|your code)\b/.test(text) && !named) return {topic:'code'};
    const tools = /\b(stack|tools?|tech|libraries|frameworks?|technolog\w*|languages?|built (with|in)|made (with|in)|did (he|you) use|what .* use)\b/.test(text) && !/sign language/.test(text);
    const role = /\b(contribut\w*|your part|your role|your impact|challenges?|results?|performance|latency|achieve\w*|how (does|did|do|was|is)|what (did|have) (you|he) (do|make|build)|tell me more|more details|explain more|how it works|what about (it|that)|go deeper)\b/.test(text);
    if (named) return {project:named,topic:tools?'tools':role?'role':'story'};
    if (topic && Object.hasOwn(faq,topic)) return {topic};
    // A new subject takes precedence over the last project in the thread.
    if (/\b(kosick|marcos work|his work|employer|current job|day job|work history)\b/.test(text)) return {topic:'work'};
    if (/\b(ai|ml|machine learning|models?|neural|deep learning|artificial intelligence|generative|computer vision|data science|tensorflow|pytorch)\b/.test(text) ||
        (/\bpython\b/.test(text) && /\b(make|build|built|made|projects?)\b/.test(text))) return {topic:'ai'};
    if (/\b(real time|live apps?)\b/.test(text)) return {topic:'realtime'};
    if (/\b(web|full stack|front ?end|back ?end|react|next js|apps?)\b/.test(text) && /\b(projects?|examples?|apps?|built|show|experience)\b/.test(text)) return {topic:'web'};
    if (/\b(all|other|list|every|everything|how many|twelve|12)\b/.test(text) && /\b(projects?|work|built|portfolio|made)\b/.test(text)) return {topic:'all'};
    if (current && !/\b(other|more projects|you work|your work|school|about you|your background|yourself|in general)\b/.test(text)) {
      if (tools) return {topic:'tools',project:current};
      if (role || /^(more|details|how|why|what else|your contribution|what about that)$/.test(text)) {
        return {topic:previous.topic==='role' && !/role|part|contribut/.test(text)?'tools':'role',project:current};
      }
      if (/\b(it|this project|that project|the project)\b/.test(text) && /\b(tell|what|describe|about|explain)\b/.test(text)) return {topic:'story',project:current};
    }
    if (previous?.cards) {
      const index=['first','second','third','fourth','fifth','sixth'].findIndex(x=>text.split(' ').includes(x));
      if(index>=0 && previous.cards[index])return {topic:'story',project:previous.cards[index]};
    }
    if (/\b(playground|games?|chess|sudoku|brick breaker|post ?cards?|photos?|camera roll|beat maker|motion lab|cube|this site|this website)\b/.test(text)) return {topic:'playground'};
    if (/\b(looking for|full time|open to|hiring|hire|opportunities|roles|career goals?|interest\w*|available|availability|freelanc\w*|collaborate|looking to|like building|love building|want to build)\b/.test(text)) return {topic:'roles'};
    if (/\b(based|time ?zone|located|location|live|vancouver|city|remote|relocat\w*|where (are you|is (he|marco)) from)\b/.test(text)) return {topic:'location'};
    if (/\b(sfu|simon fraser|degree|school|study|studied|college|graduat\w*|education\w*|university|major)\b/.test(text)) return {topic:'school'};
    if (/\b(strong\w*|best at|speciali\w*|good at|expertise|stand out)\b/.test(text)) return {topic:'strengths'};
    if (/\b(kosick|employ\w*|company|current (work|job|role)|where .*work|work (at|for|experience|history|now)|professional|job|day job|dashboard\w*|career|resume|cv|occupation|for a living|working on|experience|your work|business tools|your career)\b/.test(text)) return {topic:'work'};
    if (/\b(all|other|more|list|every|everything|how many|else|twelve|12)\b/.test(text) && (/\b(projects?|work|built|portfolio|made)\b/.test(text)||previous?.cards||current)) return {topic:'all'};
    if (/\bresearch\b/.test(text)) return {topic:'ai'};
    if (/\b(design\w*|ux|ui|figma|creativ\w*|approach|process)\b/.test(text)) return {topic:'design'};
    if (tools || /\b(skills?|programming|coding|code|python|react|typescript|javascript|next js|fastapi|docker|postgres\w*|node|frontend|backend|databases?)\b/.test(text)) return {topic:'stack'};
    if (/\b(projects?|portfolio|built|build|made|created|show me|show (me )?work|examples?|work samples?)\b/.test(text)) return {topic:'projects'};
    if (/\b(who (is|are)|whos|what do you do|what does marco do|introduc\w*|about (marco|you|him|yourself)|background|your name|bio|marco suteja)\b/.test(text) || /^(hey|hello|hi|hi marco|hey marco|marco|about|hi there|hello there|what can i ask|help)$/.test(text)) return {topic:'about'};
    if (/^(work|work history|what is your role|whats your role|role)$/.test(text))return {topic:'work'};
    if (/^(more|tell me more|what else|go on)$/.test(text) && previous?.next?.length) return pick(previous.next[0],previous);
    return null;
  }
  // When available, use the browser's already-installed model for less
  // familiar phrasing. It may select a topic, never write a public answer.
  async function localTopic(question,previous,signal) {
    let model;
    try {
      if (!window.LanguageModel?.availability || await window.LanguageModel.availability()!=='available' || signal.aborted) return;
      const choices = [...Object.keys(faq),...ids,'tools','role'];
      model = await window.LanguageModel.create({signal});
      const instruction = [
        'Classify a visitor question about developer Marco Suteja. Reply with exactly one menu key, no other text. If unrelated or unsupported, return unknown.',
        ...choices.map(key=>key+' = '+(projects[key]?.title || questions[key] || key)),
        'Last topic: '+(previous?.project || previous?.topic || 'none'),
        'Visitor question: '+JSON.stringify(question)
      ].join('\n');
      const raw = (await model.prompt(instruction,{signal})).trim();
      const key = choices.find(k=>k.toLowerCase()===raw.toLowerCase());
      if (key) return pick(key,previous);
    } catch {} finally { model?.destroy?.() }
  }
  function pick(key,previous) {
    if (ids.includes(key)) return {topic:'story',project:key};
    if (previous?.project && ['role','tools'].includes(key)) return {topic:key,project:previous.project};
    if (Object.hasOwn(faq,key)) return {topic:key};
    return {topic:key==='tools'?'stack':key==='role'?'work':'unknown'};
  }
  function answer(selection) {
    const {project,topic}=selection;
    if (!project) return {...faq[topic],topic};
    const p=projects[project];
    const body = topic==='tools'?p.title+' uses '+p.stack:p[topic];
    return {
      body,topic,project,
      links:topic==='story'?[]:['gallery'],
      next:['role','tools','all'].filter(key=>key!==topic)
    };
  }
  const portrait = '<img src="/after-hours/assets/desktop/marco.webp" width="96" height="96" alt="">';
  const dots = '<span class="typing" aria-hidden="true"><i></i><i></i><i></i></span>';
  let thread=[],draft='';
  window.askMarco=(stage,{icon})=>{
    const glyph=Postcards.glyph;
    const $=q=>stage.querySelector(q);
    stage.innerHTML='<div class="prompt-space ask">'+
      '<div class="glow day-glow" aria-hidden="true"></div><div class="glow night-glow" aria-hidden="true"></div>'+
      '<div class="conversation-head" hidden><div>'+portrait+'Ask Marco</div><button type="button" class="restart">'+glyph('compose')+'New chat</button></div>'+
      '<div class="history" role="log" aria-label="Portfolio conversation" aria-live="polite" tabindex="0" hidden><div class="thread"></div></div>'+
      '<section class="composer">'+
        '<div class="invitation"><div class="portrait">'+portrait+dots+'</div><h2>Ask Marco</h2>'+
        '<p>Get to know me, my work and the projects I’ve built.</p></div>'+
        '<form class="prompt-box">'+
          '<textarea placeholder="Ask me a question…" aria-label="Ask a question about Marco" maxlength="420" rows="2" enterkeyhint="send" autocomplete="off"></textarea>'+
          '<div class="prompt-tools">'+
            '<button type="button" class="surprise" aria-label="Suggest a question" title="Suggest a question">'+icon('die')+'</button>'+
            '<button type="button" data-query="contact" aria-label="Get in touch" title="Get in touch">'+icon('letter')+'</button>'+
            '<span class="model-label">Portfolio FAQ</span>'+
            '<button class="submit" aria-label="Send question" disabled>'+glyph('send')+'</button>'+
          '</div>'+
        '</form><div class="sample-list"></div>'+
      '</section></div>';
    const space=$('.ask'),form=$('form'),field=$('textarea'),send=$('.submit'),log=$('.history'),stream=$('.thread'),intro=$('.invitation'),chips=$('.sample-list'),head=$('.conversation-head');
    let pending,disposed=false;
    function sync() {
      draft=field.value;
      send.disabled=Boolean(pending)||!draft.trim();
    }
    function showChat(show) {
      space.classList.toggle('chatting',show);
      intro.hidden=chips.hidden=show;
      head.hidden=log.hidden=!show;
      field.rows=show?1:2;
      field.placeholder=show?'Ask a follow-up…':'Ask me a question…';
      field.style.height='';
      stage.scrollTop=0;
    }
    const prompts=keys=>keys.map(k=>'<button type="button" data-query="'+k+'">'+(projects[k]?.title || questions[k])+'</button>').join('');
    function thumbnail(key) {
      const item=projects[key];
      return '<img src="/after-hours/assets/work/'+key+'.webp" alt=""><span><strong>'+item.title+'</strong><small>'+item.caption+'</small></span>';
    }
    function renderReply(bubble,response) {
      const {body,topic,project,cards,links:destinations,next,tabs}=response;
      const image=project && topic==='story'?'<div class="project-banner">'+thumbnail(project)+'</div>':'';
      const tiles=cards?'<div class="work-list">'+cards.map(key=>'<button class="work-tile" type="button" data-query="'+key+'">'+thumbnail(key)+'</button>').join('')+'</div>':'';
      const refs=(destinations||[]).map(k=>{
        const [label,url,symbol]=links[k];
        const external=k==='github'||k==='linkedin';
        return '<a href="'+url+'"'+(external?' target="_blank" rel="noopener"':'')+'>'+icon(symbol)+label+'</a>';
      }).join('');
      const goto=(tabs||[]).map(([id,label])=>'<a data-view="'+id+'" href="#playground/'+id+'">'+label+'</a>').join('');
      bubble.innerHTML=image+'<p>'+body+'</p>'+tiles+
        (refs||goto?'<div class="references">'+refs+goto+'</div>':'')+
        (next?'<div class="follow">'+prompts(next)+'</div>':'');
    }
    function renderQuestion(question) {
      const turn=document.createElement('div');
      turn.className='turn';
      turn.innerHTML='<p class="question"></p><div class="reply">'+dots+'</div>';
      turn.firstChild.textContent=question;
      stream.append(turn);
      return turn;
    }
    function scrollToTurn(turn){
      log.scrollTop+=turn.getBoundingClientRect().top-log.getBoundingClientRect().top-10;
    }
    async function submit(input,key,context) {
      if (disposed || pending) return;
      const question=input.trim();
      if (!question) return;
      const previous=context||thread.at(-1)?.response;
      const request=pending=new AbortController();
      field.value='';field.style.height='';
      if (matchMedia('(pointer:coarse)').matches) field.blur();
      sync();
      if(!thread.length)showChat(true);
      const turn=renderQuestion(question);
      scrollToTurn(turn);
      let result=key?pick(key,previous):matchQuestion(question,previous);
      if(!result) {
        let timer;
        result=await Promise.race([
          localTopic(question,previous,request.signal),
          new Promise(resolve=>{timer=setTimeout(resolve,2400);request.signal.addEventListener('abort',()=>resolve(),{once:true})})
        ]);
        clearTimeout(timer);
      }
      if(disposed||request.signal.aborted)return;
      request.abort();pending=null;
      const response=answer(result||{topic:'unknown'});
      thread.push({question,response});
      turn.__response=response;
      renderReply(turn.lastChild,response);
      scrollToTurn(turn);
      sync();
    }
    form.onsubmit=e=>{e.preventDefault();submit(field.value)};
    field.oninput=()=>{
      if(thread.length){
        field.style.height='auto';
        field.style.height=Math.min(90,field.scrollHeight)+'px';
      }
      sync();
    };
    field.onkeydown=e=>{
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
        e.preventDefault();if(!send.disabled)form.requestSubmit();
      }
    };
    space.addEventListener('click',e=>{
      const target=e.target.closest('button[data-query]');
      if (!target)return;
      const key=target.dataset.query;
      submit(projects[key]?'Tell me about '+projects[key].title:questions[key],key,target.closest('.turn')?.__response);
    });
    $('.restart').onclick=()=>{
      pending?.abort();pending=null;thread=[];stream.replaceChildren();
      field.value='';showChat(false);sync();
      if(!matchMedia('(pointer:coarse)').matches)field.focus({preventScroll:true});
    };
    const ideas=['What’s your strongest technical area?','How does SpeakEasy work?','Tell me about FOUR Clothing','Where did you study?','Show me your AI projects','What’s your tech stack?','What is GitWrapped?','What did you build at Kosick?','How do I reach you?'];
    $('.surprise').onclick=()=>{
      const other=ideas.filter(item=>item!==field.value);
      field.value=other[Math.floor(Math.random()*other.length)];field.oninput();field.focus({preventScroll:true});
    };
    chips.innerHTML=prompts(['about','projects','work']);
    showChat(Boolean(thread.length));
    for(const pair of thread) {
      const turn=renderQuestion(pair.question);
      turn.__response=pair.response;
      renderReply(turn.lastChild,pair.response);
    }
    if(thread.length) scrollToTurn(stream.lastChild);
    field.value=draft;field.oninput();
    return ()=>{disposed=true;pending?.abort()};
  };
})();
