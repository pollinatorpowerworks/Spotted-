const $=id=>document.getElementById(id),page=$('page'),modal=$('modal')
function landscape(){
 let seed=47,r=()=> (seed=seed*16807%2147483647)/2147483647
 let s='<defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" stitchTiles="stitch"/></filter><path id="pine" d="M0 0l-9 27 4-2-10 21 6-3-13 25 9-4-15 28 25-6v14h6V86l25 6-14-26 8 3-13-26 7 4-11-23 5 3Z"/></defs><circle cx="552" cy="253" r="62" fill="#fff2b7"/>'
 const path=(d,c)=>s+='<path fill="'+c+'" d="'+d+'"/>'
 for(let i=0;i<20;i++){let x=r()*1000,y=70+r()*165;path('M'+x+' '+y+'q35 -9 58 -5q14 -14 46 0l44 5Z','#fff3cb77')}
 for(let j=0;j<4;j++){
 let c=['#d28350','#96664b','#507062','#27554a'][j],d='M0 410'
 for(let x=0;x<=1000;x+=5){
 let y=248+j*26-Math.abs(500-x)*.18+Math.sin(x/51+j*3)*21+Math.sin(x/23+j)*9+r()*6
 d+='L'+x+' '+y
 if(j>1){let h=(8+r()*34)*(1+Math.abs(x-500)/500);s+='<use href="#pine" transform="translate('+x+' '+(y-h*.8)+') scale('+h/100+')" fill="'+c+'"/>'}
 }path(d+'L1000 410Z',c)}
 path('M0 324H1000V410H0Z','#eda15e')
 for(let i=0;i<90;i++){let x=373+r()*258,y=325+r()*85;path('M'+x+' '+y+'h'+(r()*60)+'l-7 2h-39Z',Math.abs(x-548)<40?'#ffe6a2':'#cc764a')}
 for(let j of [-1,1]){
 s+='<g transform="translate(500 0) scale('+j+' 1)">'
 path('M-60 410L90 379 24 371 150 344 72 334 510 276V410Z','#133e35')
 for(let i=0;i<66;i++){let x=110+r()*420,h=(x-74)*(.28+r()*.85);s+='<use href="#pine" transform="translate('+x+' '+(366-h)+') scale('+h/100+')" fill="#133e35"/>'}
 s+='</g>'}
 for(let [x,y,k] of [[645,128,.8],[663,106,1],[686,148,.58],[706,118,.42]])s+='<path transform="translate('+x+' '+y+') scale('+k+')" fill="#193e33" d="M-20-6Q-6-6 0 0Q6-9 20-11Q7-5 0 6Q-8-2-20-6"/>'
 $('art').innerHTML=s+'<rect width="100%" height="100%" filter="url(#grain)" opacity=".14" style="mix-blend-mode:multiply"/>'
}
landscape()
const cats=['Birds','Flowers & plants','Trees','Fungi','Insects','Tracks & signs','Mosses, lichens & ferns']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const uid=()=>crypto.randomUUID(),load=(k,d)=>JSON.parse(localStorage.getItem('woods-'+k)||'null')??d
function put(k,v){localStorage.setItem('woods-'+k,JSON.stringify(v))}
let key=load('key',uid()),g=load('current',null),pals=load('friends',[]),historyList=load('history',[]),walks=load('walks',[]),mode=0,minutes=60,names=[''],selected=0,offset=0,offline=false,busy=false
put('key',key)
const guides='<p><a target="_blank" rel="noopener" href="https://www.merlinbirds.org/">Merlin Bird ID</a> suggests birds from sounds or photos. <a target="_blank" rel="noopener" href="https://www.inaturalist.org/pages/seek_app">Seek by iNaturalist</a> helps identify plants and animals. Install these separately before your walk.</p><p>Compare features with a field guide or ask a naturalist. An app suggestion can be wrong. Never taste wild finds or use an app to decide what’s edible. <a href="https://www.nps.gov/gate/learn/nature/mushrooms.htm" target="_blank" rel="noopener">Park safety</a></p>'
function pop(title,body){modal.innerHTML='<div class="line"><h2>'+title+'</h2><button class="link" aria-label="Close" onclick="modal.close()">✕</button></div>'+body+'<div id="error" role="alert"></div>';modal.showModal();modal.scrollTop=0}
let timeout
function msg(s){if(modal.open){const alert=$('error');alert.textContent=s;alert.scrollIntoView({block:'center'});return}$('toast').textContent=s;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').textContent='',4500)}
const hosted=location.protocol!=='file:'
const vercelGame=document.currentScript?.dataset?.api
const online=hosted&&document.currentScript?.dataset?.static!=='true'
const invite=()=>online&&/^#join=[A-Z2-9]{8}$/i.test(location.hash)?location.hash.slice(6).toUpperCase():''
let step=1,walkCode=invite()
mode=online?(walkCode?2:null):0
const accessNote=location.hostname?.endsWith('.chatgpt.site')?'<div class="notice"><b>Private preview</b><br>Only the owner can open this site right now. Friends need site access before a link or code will work. To play together today, choose <b>One phone</b>.</div>':''
let account=null,accountMessage='',accountBusy=false,googleReady=false
let atIntro=!walkCode
function titleScreen(show){
 atIntro=show
 $('credits').hidden=$('hero').hidden=!show
 $('nav').hidden=page.hidden=show
 $('fresh').hidden=!g||!!g.code
 $('enter').textContent=g?(over()?'View results':'Resume walk'):googleReady&&!account?'Continue as guest':'Get started'
}
function freshStart(){
 pop('Start a new walk?', '<p>Your current one-phone walk will end. Its finds will be saved in your journal.</p><button class=primary onclick="archive()">Save and start over</button><button class=link onclick="modal.close()">Keep current walk</button>')
}
function showIntro(){
 titleScreen(true)
 window.scrollTo(0,0)
}
function resumeWalk(){
 titleScreen(false)
 render()
 if(g?.code)poll()
 window.scrollTo(0,0)
}
function choose(next){
 if(g){
 pop('Walk in progress',`<p>Resume your current walk and finish it before starting another. Save your journal to return here.</p><button class=primary onclick="modal.close();resumeWalk()">Resume walk</button>`)
 return
 }
 step=1;mode=next
 if(next!==2){walkCode='';if(invite())history.replaceState(null,'',location.pathname)}
 home()
 window.scrollTo(0,0)
}
function modeHelp(){
 if(!online||!g||over())return ''
 if(!g.code&&online)return '<p class="notice"><b>One phone · no walk code</b><br>Pass this device to log finds. To host or join on separate phones, tap <b>Finish walk</b>, then <b>Finish now</b> and <b>Save journal &amp; return</b>.</p>'
 if(g.end)return '<p class="notice"><b>Group walk · joining closed</b><br>New players can join the next walk before the timer starts.</p>'
 return '<p class="notice">The timer hasn’t started. Only the host can start it.</p>'
}
function invitationText(room){
 const link=location.origin+location.pathname+'#join='+room.code
 return `${room.teams[0]} invited you to play Spotted! 🌲

Join a ${room.minutes}-minute nature hunt. Look for birds, plants and other wildlife on your walk. Identify different species to earn points. Highest score wins!

Open the link and enter a nickname before the host starts. No download or account needed.

${link}
Walk code: ${room.code}

Brought to you by Pollinator PowerWorks. Concept by Ron Martino of ACES.`
}
async function copyInvite(){
 const text=invitationText(g)
 try{await navigator.clipboard.writeText(text);msg('Invitation copied. Paste it into a message to your friends.')}
 catch{pop('Copy invitation','<p>Select the text below and copy it into your message.</p><textarea readonly style="width:100%;font:inherit" rows="12" aria-label="Invitation" onclick="this.select()">'+esc(text)+'</textarea>')}
}
async function shareInvite(){
 try{await navigator.share({title:'Join me for Spotted!',text:invitationText(g)})}
 catch(e){if(e.name!=='AbortError')msg('Couldn’t open sharing. Try Copy invitation.')}
}
async function showInvitation(code){
 const heading=$('invitationHost')
 if(!heading||!vercelGame||typeof fetch==='undefined')return
 try{
 const response=await fetch(vercelGame,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',key,code}),signal:AbortSignal.timeout(8000)})
 const info=await response.json()
 if(heading!==$('invitationHost')||code!==walkCode)return
 if(response.ok)heading.textContent=info.host+' invited you to a '+info.minutes+'-minute nature hunt.'
 else if(response.status===400)heading.textContent=info.error
 }catch{ /* The game explanation and prefilled code work without a preview. */ }
}
const hostHelp='Enter your nickname or team, choose a time and tap <b>Create walk code</b>. Tap <b>Copy invitation</b> and paste the message into your group chat. Wait for every name to appear before tapping <b>Start together</b>.'
const joinHelp='Ask the host for the eight-character code. Enter a unique nickname or team and the code, then tap <b>Join walk</b> before the timer starts.'
function rules(){pop('How to play',`${modeHelp()}<h3>Solo or shared</h3><p>Add a name for each player or team. Choose 30, 60 or 90 minutes and tap <b>Start walk on this phone</b>. Pass the phone and select the right name for each find. No code needed. Once loaded, the game saves finds and photos in this browser even when offline.</p>
${online?`<h3>Group play</h3><p>Each phone needs Wi-Fi or cellular data. One person hosts. Everyone else enters the host’s code before the timer starts.</p><p><b>Host a walk.</b> ${hostHelp}</p><p><b>Join a walk.</b> ${joinHelp}</p><p>Friends saves nicknames on this device. It doesn’t send invitations.</p>`:''}
<h3>Find and score</h3><p>Look for a bird, plant, tree, fungus and insect. Tracks and mosses are optional. Photograph from a distance and leave everything in place.</p>
<p>Tap <b>Log a find</b>. Choose a category and enter a species or description. Save uncertain finds for zero points. Tap <b>Edit</b> before time runs out to update them.</p>
<p>Once you’ve checked the species, choose <b>Yes, I checked it</b>, enter your source and choose 1–10 points. Agree on points as a group. Count each species once per team, even under different names.</p>
<p>Highest score wins. Ties share the win. Tap <b>Save journal &amp; return</b> to keep the results on this device. Open <b>Journal → My Walks</b> to revisit them.</p>`+guides)}
function removeButton(name,action){
 const label=esc('Remove '+name)
 return `<button type="button" class="remove-person" title="${label}" aria-label="${label}" onclick="${action}"><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M9 9l6 6m0-6-6 6"/></svg></button>`
}
function updatePlayer(input,i){
 names[i]=input.value
 const remove=input.nextElementSibling
 if(remove){
 remove.title='Remove '+(input.value.trim()||'player '+(i+1))
 remove.setAttribute('aria-label',remove.title)
 }
}
function friends(){pop('Friends','<p>Save nicknames '+(account?'in your account':'on this device')+'. Adding a friend here does not invite them or grant site access.</p><form class="line player-row" onsubmit="addFriend(event)"><input id="pal" aria-label="Nickname" placeholder="Nickname" maxlength=30 required><button type="submit" class="add-friend" aria-label="Add friend" title="Add friend"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg></button></form>'+pals.map((n,i)=>`<div class="line item player-row"><b>${esc(n)}</b>${g||mode===null||step!==(mode===2?2:1)?'':`<button onclick="pick(${i})">Select</button>`}${removeButton(n,`removeFriend(${i})`)}</div>`).join(''))}
function removeFriend(i){
 const next=pals.filter((_,index)=>index!==i)
 saveCollection('friends',next)
 pals=next
 friends()
}
function addFriend(e){e.preventDefault();let n=$('pal').value.trim();if(!n||pals.some(p=>p.toLowerCase()===n.toLowerCase()))return msg('Choose a new nickname.');const next=[...pals,n];saveCollection('friends',next);pals=next;friends()}
function pick(i){if(mode)names[0]=pals[i];else if(!names.includes(pals[i])){let j=names.indexOf('');if(j<0)names.push(pals[i]);else names[j]=pals[i]}modal.close();home()}
const backButton=(fn,label='Back')=>`<button type="button" class="back-button" onclick="${fn}"><svg aria-hidden="true" focusable="false" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>${label}</button>`
const button=(title,fn,on=false)=>`<button type="button" class="${on?'active':''}" onclick="${fn}">${esc(title)}</button>`
function goStep(n){
 step=n
 home()
 window.scrollTo(0,0)
}
function advance(e){
 e.preventDefault()
 if(busy)return
 if(step===3)return begin(e)
 if(mode===2&&step===1){
 walkCode=walkCode.trim().toUpperCase()
 if(!/^[A-Z2-9]{8}$/.test(walkCode))return msg('Enter all eight characters from the host.')
 }else if(step===(mode===2?2:1)){
 const seen=new Set()
 for(const name of names.slice(0,mode?1:undefined)){
 const n=name.trim().replace(/\s+/g,' ').toLowerCase()
 if(!n||seen.has(n))return msg('Give each player or team a different name.')
 seen.add(n)
 }
 }
 goStep(step+1)
}
function home(){
 titleScreen(false)
 if(mode===null){
 page.innerHTML=`<h2>How are you playing?</h2>
 <section class="play-mode" aria-labelledby="solo-title">
 <h3 id="solo-title">Solo or shared</h3>
 <p>Works offline once loaded.</p>
 <div class="play-options">
 <button class="choice" onclick="choose(0)"><strong>Play on one phone</strong><span>Play alone or take turns with friends.</span></button>
 </div></section>
 <section class="play-mode" aria-labelledby="group-title">
 <h3 id="group-title">Group play</h3>
 <p>Wi-Fi or cellular data required on each phone.</p>
 <div class="play-options">
 <button class="choice" onclick="choose(1)"><strong>Host a walk</strong><span>Create a game and invite friends.</span></button>
 <button class="choice" onclick="choose(2)"><strong>Join a walk</strong><span>Enter the code from your host.</span></button>
 </div></section>
 ${accessNote}`
 return
 }
 const joining=mode===2, host=mode===1, nameStep=joining?2:1
 const title=['One phone','Host a walk','Join a walk'][mode]
 const players=names.slice(0,mode?1:undefined)
 let body,action
 if(step===nameStep){
 body=`<h2>${mode?'What’s your name?':'Who’s playing?'}</h2>
 <p>${mode?'Use a nickname or team name. Each phone gets one score.':'Add a name for each player or team. Everyone will use this phone.'}</p>
 ${players.map((n,i)=>`<div class="line player-row"><input aria-label="Player ${i+1}" value="${esc(n)}" oninput="updatePlayer(this,${i})" maxlength=30 placeholder="Player or team ${i+1}" required>${!mode&&names.length>1?removeButton(n.trim()||'player '+(i+1),'names.splice('+i+',1);home()'):''}</div>`).join('')}
 ${!mode?button('＋ Add player or team',"names.push('');home()"):''}<button type=button class=link onclick="friends()">Saved names</button>
 ${host?accessNote:''}`
 action=joining?'Review walk':'Choose walk length'
 }else if(joining&&step===1){
 body=`${invite()?`<div class=tag>You're invited</div><h2>Play Spotted!</h2>
 <p><strong id=invitationHost>Join your friends for a nature hunt.</strong></p>
 <p>On your walk, look for birds, plants, trees, fungi and insects. Identify different species to earn points. Highest score wins!</p>
 <p>Your code is filled in. Choose a nickname and tap <b>Join walk</b> before the host starts. You’ll need Wi-Fi or cellular data. No account or download needed.</p>
 <small>Brought to you by <a href="https://www.pollinatorpowerworks.org/" target="_blank" rel="noopener noreferrer">Pollinator PowerWorks</a>. Concept by Ron Martino of <a href="https://www.aces-alliance.org/" target="_blank" rel="noopener noreferrer">ACES</a>.</small>`:'<h2>What’s the walk code?</h2><p>Ask the host for the eight-character code. Join before the timer starts.</p>'}
 <label>Walk code<input id=code value="${esc(walkCode)}" oninput="walkCode=this.value" maxlength=8 minlength=8 required spellcheck=false placeholder="8 characters" autocapitalize=characters></label>${accessNote}`
 action='Enter your name'
 }else if(step===2){
 body=`<h2>How long will you walk?</h2><p>The timer starts only when you choose to begin.</p>
 ${[30,60,90].map(n=>`<button type=button aria-pressed="${minutes===n}" class="choice ${minutes===n?'active':''}" onclick="minutes=${n};home()">${n} minutes ${minutes===n?'✓':''}</button>`).join('')}`
 action='Review walk'
 }else{
 body=`<h2>${joining?'Ready to join?':host?'Ready to invite players?':'Ready to start?'}</h2><p class=item>${players.map(esc).join(' · ')}<br><b>${joining?'Walk code · '+esc(walkCode):minutes+' minutes'}</b></p>
 <p>${joining?'You’ll wait for the host to start the timer.':host?'Next, share your code and wait for everyone. Creating the code does not start the walk.':'Starting begins the timer. Tap a category like Birds to record your first find. Other phones cannot join.'}</p>
 ${mode?'<small>Keep your code within your group. Your group sees nicknames, finds and ID sources. Photos stay on your phone. Rooms expire after 24 hours.</small>':''}`
 action=['Start walk on this phone','Create walk code','Join walk'][mode]
 }
 page.innerHTML=`<div class=line>${step>1?backButton('goStep(step-1)'):online?backButton('choose(null)'):button('Home','showIntro()')}<b>${title}</b></div>
 <div class=tag>Step ${step} of ${3+Number(host)}</div>
 <form onsubmit="advance(event)">${body}<button class="primary orange">${action}</button></form>`
 if(joining&&step===1&&invite())showInvitation(walkCode)
}
async function remote(action,extra={}){
 if(busy){msg('Sync in progress. Try again in a moment.');return false}
 busy=true
 try{
 let res=await fetch(vercelGame||'/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key,code:g?.code,...extra}),signal:AbortSignal.timeout(9000)})
 let data=await res.json()
 if(data.error){
 if(action!=='read')msg(data.error)
 else if(res.status===400){g.expired=true;put('current',g);render();msg(data.error)}
 return false
 }
 offset=data.now-Date.now();g=data;offline=false;selected=g.me;persist();return true
 }catch(e){offline=true;if(action!=='read')msg('Could not sync with the group. Check your connection and try again.');return false}finally{busy=false}
}
function persist(){put('current',g);render()}
async function begin(e){
 e.preventDefault()
 let teams=names.map(n=>n.trim().replace(/\s+/g,' '))
 if(!teams[0])return msg('Enter a nickname.')
 if(mode){
 if(await remote(mode===1?'host':'join',{minutes,name:teams[0],code:walkCode})){
 if(invite())history.replaceState(null,'',location.pathname)
 walkCode=''
 }
 return
 }
 if(teams.some(n=>!n)||new Set(teams.map(n=>n.toLowerCase())).size!==teams.length)return msg('Use a different name for each player.')
 const started=Date.now()
 g={teams,finds:[],minutes,started,end:started+minutes*60000,owner:true};selected=0;offset=0;persist()
}
const over=()=>g.end&&g.end<=Date.now()+offset
function clock(){if(atIntro){if(g&&over())$('enter').textContent='View results';return}if(!$('clock'))return;let t=Math.ceil((g.end-Date.now()-offset)/1000);if(t<=0)return render();$('clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function entries(list,edit=false){return list.map(f=>`<div class="line item">${load(f.id,'')?`<img class=photo alt="Find" src="${load(f.id,'')}">`:''}<div style="flex:1"><b>${esc(f.name)}</b><br><small>${esc(f.team??g.teams[f.i])} · ${cats[f.cat]}<br>${f.points?'Player checked · '+esc(f.source):'Needs ID'}</small></div><b>${f.points} ${f.points===1?'pt':'pts'}</b>${edit&&(!g.code||g.me===f.i)?button('Edit',"entry('"+f.id+"')"):''}</div>`).join('')||'<p>No discoveries yet.</p>'}
function journal(){
 pop('Field journal',`<section class=account hidden></section><button class="choice active" onclick="myWalks()"><strong>My Walks →</strong><span>View saved walks, scores and discoveries</span></button>
 ${account?'':'<p>Guest discoveries stay in this browser. Clearing site data removes them.</p>'}
 <h3>All discoveries</h3>`+entries([...(g?.finds||[]),...walks.flatMap(w=>w.finds),...historyList]))
 paintAccount()
}
function scores(w){
 return w.teams.map((n,i)=>({n,sum:w.finds.filter(f=>f.i===i).reduce((a,f)=>a+f.points,0)})).sort((a,b)=>b.sum-a.sum)
}
function walkDate(w){
 return new Date(w.started||w.ended).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
}
function duration(w){
 if(!w.started)return w.minutes+' min planned'
 const secs=Math.max(0,Math.floor((w.ended-w.started)/1000))
 return secs<60?secs+' sec':Math.floor(secs/60)+' min'+(secs%60?' '+secs%60+' sec':'')
}
function myWalks(){
 pop('My Walks',backButton('journal()','Back to Journal')+
 (walks.map((w,i)=>`<button class="choice" onclick="walkDetails(${i})"><strong>${walkDate(w)}</strong>
 <span>${duration(w)} · ${w.finds.length} ${w.finds.length===1?'find':'finds'}${w.partial?' · Partial results':''}</span>
 <span>${w.teams.map(esc).join(' · ')}</span></button>`).join('')||
 '<p>No saved walks yet. Finish a walk and tap <b>Save journal &amp; return</b> to see it here.</p>')+
 (historyList.length?'<h3>Earlier discoveries</h3><p>These finds were saved without walk dates.</p>'+entries(historyList):''))
}
function walkDetails(i){
 const w=walks[i]
 pop('Walk details',backButton('myWalks()','Back to My Walks')+`
 <h3>${walkDate(w)}</h3><p>${duration(w)} · ${w.group?'Separate phones':'One phone'}</p>
 <div class=tag>${w.partial?'Last saved scores':'Final scores'}</div>
 ${scores(w).map(t=>`<div class="line item"><strong>${esc(t.n)}</strong><b>${t.sum} ${t.sum===1?'pt':'pts'}</b></div>`).join('')}
 <h3>Discoveries</h3>`+entries(w.finds))
}
function checklist(finds,player){
 const hits=cats.map((_,i)=>finds.some(f=>f.i===player&&f.cat===i&&f.points>0))
 return {hits,count:hits.slice(0,5).filter(Boolean).length}
}
function render(){
 if(atIntro)return titleScreen(true)
 if(!g)return home()
 if(g.expired){
 titleScreen(false)
 page.innerHTML='<h2>Walk unavailable</h2><p>This room has expired or is no longer available. Keep your saved finds and return to setup.</p><button class=primary onclick="archive()">Save journal &amp; return</button>'
 return
 }
 titleScreen(false)
 $('hero').hidden=true
 const progress=checklist(g.finds,selected)
 let done=over(),rank=scores(g)
 let winners=rank.filter(t=>t.sum===rank[0].sum).map(t=>esc(t.n)).join(' &amp; ')
 page.innerHTML=`${g.code?`<div class=line><b>${g.owner?'Host':'Player'} · ${esc(g.teams[g.me])}</b><small id=sync>${offline?'Reconnecting…':'Group walk'}</small>${!done?button('Refresh','poll()'):''}</div>`:''}
 ${!g.end?`${g.owner?'<div class=tag>Step 4 of 4 · Invite and start</div>':''}<h2 style="margin-top:20px">${g.owner?'Waiting for players':'You’re in!'}</h2>
 <p>${g.minutes} minutes · Timer hasn’t started</p>
 ${g.owner?`<p>Send this invitation to your group before you start.</p><div class="notice" style="white-space:pre-line;overflow-wrap:anywhere">${esc(invitationText(g))}</div><div class=row>${button('Copy invitation','copyInvite()',true)}${navigator.share?button('Share invitation','shareInvite()'):''}</div>${accessNote}`:'<p>Stay on this page. Your timer starts automatically when the host taps <b>Start together</b>.</p>'}
 <h3>Joined (${g.teams.length})</h3>
 ${g.teams.map((n,i)=>`<div class=item>${esc(n)}${i===g.me?' (you)':''}${i===0?' · Host':''}</div>`).join('')}
 ${g.owner?`<p>Check that everyone is listed. <b>Starting locks the group.</b> Nobody can join later.</p><button class=primary onclick="confirmStart()">Start together</button>`:''}`
 :`${done?`<div class="badge center"><img alt="" src="spotted.svg"><div class=tag>Spotted!</div><h2>${rank[0].sum?'Trail champion':'Walk complete'}</h2><strong style="max-width:190px">${rank[0].sum?winners:'Field explorer'}</strong><b>${rank[0].sum} ${rank[0].sum===1?'point':'points'}</b></div><div class=center>${button('Print badge','window.print()')}</div>`:`<div class=line>${online&&!g.code?button('Home','showIntro()'):''}<div class=tag>${g.code?'Group walk · joining closed':'One phone · no walk code'}</div></div><small>${g.code?'New players can join the next walk.':'Pass this device to log finds. Other phones cannot join.'}</small>${online&&!g.code?button('How do I switch?','rules()'):''}<div class="line item"><span id=clock class=clock></span>${g.owner?button('Finish walk','finish()'):''}</div><h2 style="margin-top:18px">What did you spot?</h2><p>Tap a category below to add a find. You can add more than one species in each category.</p>`}
 <div class=tag>Discovery checklist</div>${g.teams.length>1&&!g.code?`<select aria-label="Checklist player" onchange="selected=+this.value;render()">${options(g.teams,selected)}</select>`:''}
 <p><b>${esc(g.teams[selected])} · ${progress.count} of 5 main categories</b></p>
 <div class=categories>${cats.map((n,i)=>{
 const hit=progress.hits[i]
 const label=(hit?'✓ ':'')+n+(i>4?' (optional)':'')
 return done?`<span class="chip ${hit?'done':''}">${label}</span>`:`<button class="${hit?'done':''}" onclick="entry(null,${i})"><span>${label}</span><b aria-hidden="true">＋</b></button>`
 }).join('')}</div>
 <p class=note>Scoring a find checks off its category. Highest score wins, even with an incomplete checklist.</p>
 <div class=tag>${done?'Final scores':'Leaderboard'}</div>
 ${rank.map(t=>`<div class="line item"><strong>${esc(t.n)}</strong><b>${t.sum} ${t.sum===1?'pt':'pts'}</b></div>`).join('')}
 <div class=tag>Field notes</div>${entries(g.finds,!done)}`}
 ${done||(g.code&&(!g.owner||!g.end))?button(done?'Save journal & return':'Leave walk','leave()'):''}`
 clock()
}
function options(list,value){return list.map((n,i)=>`<option value="${i}" ${value===i?'selected':''}>${esc(n)}</option>`).join('')}
function identificationTools(cat){
 const seek='<a href="https://www.inaturalist.org/pages/seek_app" target="_blank" rel="noopener">Seek by iNaturalist</a>'
 const plant='<a href="https://identify.plantnet.org/" target="_blank" rel="noopener">Identify a plant with Pl@ntNet</a>'
 const merlin='<a href="https://www.merlinbirds.org/" target="_blank" rel="noopener">Merlin Bird ID</a>'
 const text=cat===0?`Use ${merlin} for birdsong or a photo. Open the installed app to try Sound ID or Photo ID.`:
 [1,2,6].includes(cat)?`${plant}. Choose a plant photo on its website. You can also try ${seek}.`:
 cat===5?'For tracks, compare the shape and size with a local field guide or ask a naturalist.':
 `Try ${seek}. Open its camera and point it at your find from a safe distance.`
 return `<div class=notice>${text}<p class=note>These tools open separately. Check the suggestion, then return here to enter the name yourself. Never use a suggestion to decide what’s edible.</p></div>`
}
let shareFile
async function preparePhoto(id){
 shareFile=null
 $('shareArea').hidden=true
 const file=$('photo').files[0]
 try{
 const data=file?await photoData(file):load(id,'')
 if(!data)return
 $('preview').src=data
 $('shareArea').hidden=false
 const bytes=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))
 shareFile=new File([bytes],'spotted.jpg',{type:'image/jpeg'})
 $('sendPhoto').hidden=!(navigator.share&&navigator.canShare?.({files:[shareFile]}))
 }catch{msg('Unable to preview the photo. Try a smaller JPEG.')}
}
async function sharePhoto(){
 try{await navigator.share({files:[shareFile]})}
 catch(e){if(e.name!=='AbortError')msg('Open the identification tool separately and select your original photo.')}
}
const sources=['Merlin Bird ID','Seek by iNaturalist','Pl@ntNet','iNaturalist','Field guide','Naturalist']
function sourcePicker(saved=''){
 const custom=!!saved&&!sources.includes(saved)
 return `<label>Source you checked (required)
 <select aria-required="true" aria-describedby="sourceError" id=source onchange="changeSource()">
 <option value="">Choose a source</option>
 ${sources.map(n=>`<option value="${esc(n)}" ${n===saved?'selected':''}>${esc(n)}</option>`).join('')}
 <option value="other" ${custom?'selected':''}>Other</option></select></label>
 <div class=problem id=sourceError role=alert></div>
 <label id=customLabel ${custom?'':'hidden'}>Other source (required)
 <input id=customSource maxlength=80 aria-describedby="customSourceError" value="${custom?esc(saved):''}" oninput="clearField(this)" placeholder="Name the source you used"></label>
 <div class=problem id=customSourceError role=alert></div>`
}
function changeSource(){
 clearField($('source'))
 clearField($('customSource'))
 $('customLabel').hidden=$('source').value!=='other'
 if(!$('customLabel').hidden)$('customSource').focus()
}
function checkedSource(){
 return $('source').value==='other'?$('customSource').value.trim():$('source').value
}
function entry(id,category=0){
 if(over())return
 const f=g.finds.find(f=>f.id===id)||{id:uid(),i:selected,cat:category,points:0}
 pop(id?'Edit discovery':cats[category],`<form onsubmit="recordStep(event,'${f.id}')">
 <section id=describe><div class=tag>Step 1 of 2 · Describe</div>
 <label>Player or team<select id=who ${g.code?'disabled':''}>${options(g.teams,f.i)}</select></label>
 <label>Category<select id=cat onchange="hint();modal.querySelector('h2').textContent=cats[this.value]">${options(cats,f.cat)}</select></label>
 <label>What did you see?<input id=species required maxlength=40 value="${esc(f.name||'')}"></label>
 <small>Use the species name if you know it. Otherwise describe what you saw.</small>
 <label>Photo · optional, saved on this phone<input type=file accept="image/*" id=photo></label>
 <button type=submit class=primary>Next · Check identification</button></section>
 <section id=identify hidden><div class=tag>Step 2 of 2 · Identify</div>
 <p id=summary></p><div id=tools></div>
 <div id=shareArea hidden><img class=photo id=preview alt="Your find"><button hidden id=sendPhoto type=button onclick="sharePhoto()">Share photo with another app</button><p class=note>Photos stay on your device unless you choose to share. Available apps depend on your phone.</p></div>
 <h3>Did you check the species?</h3>
 <button type=button class="choice ${f.points?'':'active'}" id=later onclick="scoring(false)"><strong>Not yet</strong><span>Save for 0 points. Edit in Field notes before time runs out.</span></button>
 <button type=button class="choice ${f.points?'active':''}" id=verified onclick="scoring(true)"><strong>Yes, I checked it</strong><span>Enter the source and choose your points.</span></button>
 <input type=checkbox hidden id=checked ${f.points?'checked':''}>
 <div id=checks ${f.points?'':'hidden'}><label>Species name (required)<input aria-required="true" aria-describedby="confirmedError" oninput="clearField(this)" id=confirmed maxlength=40 value="${f.points?esc(f.name):''}" placeholder="Enter the name you checked"></label><div class=problem id=confirmedError role=alert></div>${sourcePicker(f.source)}<label>Family points<select id=pts>${options(Array.from({length:10},(_,i)=>i+1),f.points-1)}</select></label><small>Agree on points together. Score each species once per team.</small></div>
 <button id=saveFind class=primary type=submit>${f.points?'Save and score':'Save for later'}</button>
 ${backButton('describeAgain()','Back to description')}</section></form>`)
 hint()
}
function hint(){
 $('species').placeholder=['Small yellow bird','Purple flower','Tree with peeling bark','Orange mushroom','Blue butterfly','Paw prints','Fern by a rock'][+$('cat').value]
}
function clearField(input){
 input.removeAttribute('aria-invalid')
 $(input.id+'Error').textContent=''
}
function invalidField(id,text){
 const input=$(id)
 input.setAttribute('aria-invalid','true')
 $(id+'Error').textContent=text
 input.focus({preventScroll:true})
 input.scrollIntoView({block:'center'})
}
function scoring(checked){
 clearField($('source'))
 clearField($('confirmed'))
 clearField($('customSource'))
 $('error').textContent=''
 $('checked').checked=checked
 $('checks').hidden=!checked
 $('later').classList.toggle('active',!checked)
 $('verified').classList.toggle('active',checked)
 $('saveFind').textContent=checked?'Save and score':'Save for later'
}
function describeAgain(){
 $('describe').hidden=false;$('identify').hidden=true;$('error').textContent='';modal.scrollTop=0
}
function recordStep(e,id){
 e.preventDefault()
 if($('describe').hidden){
 const btn=$('saveFind')
 if(btn.disabled)return
 btn.disabled=true
 return save(e,id).catch(()=>msg('Could not complete this save. Check your entry and try again.')).finally(()=>{btn.disabled=false})
 }
 if(!$('species').value.trim())return msg('Add a name or description first.')
 $('tools').innerHTML=identificationTools(+$('cat').value)
 preparePhoto(id)
 if(!$('confirmed').value)$('confirmed').value=$('species').value.trim()
 $('summary').textContent=cats[+$('cat').value]+' · '+$('species').value.trim()
 $('describe').hidden=true;$('identify').hidden=false;$('error').textContent='';modal.scrollTop=0
}
async function photoData(file){
 const img=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,560/Math.max(img.width,img.height))
 canvas.width=img.width*scale;canvas.height=img.height*scale;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();return canvas.toDataURL('image/jpeg',.72)
}
async function save(e,id){
 e.preventDefault()
 const f={id,i:+$('who').value,cat:+$('cat').value,name:$($('checked').checked?'confirmed':'species').value.trim().replace(/\s+/g,' '),points:$('checked').checked?1+Number($('pts').value):0,source:$('checked').checked?checkedSource():''}
 $('error').textContent=''
 if(over())return msg('Time is up. This find could not be scored.')
 if(!f.name)return invalidField('confirmed','Enter the species name you checked.')
 if(f.points&&!f.source&&$('source').value==='other')return invalidField('customSource','Name the source you used or choose one from the list.')
 if(f.points&&!f.source)return invalidField('source','Choose the app, guide or person you checked with. If you’re unsure, select “Not yet” to save for later.')
 if(f.points&&g.finds.some(x=>x.id!==id&&x.points&&x.i===f.i&&x.name.toLowerCase()===f.name.toLowerCase()))return invalidField('confirmed',f.name+' already scored for this team. Edit the original find in Field notes instead.')
 const file=$('photo').files[0]
 if(file)try{put(id,await photoData(file))}catch{return msg('Could not store this photo. Try a smaller JPEG or clear the photo selection.')}
 if(over())return msg('The walk has ended.')
 if(g.code){if(!await remote('save',f))return}
 else{
 const next={...g,finds:[f,...g.finds.filter(x=>x.id!==id)]}
 try{put('current',next)}catch{return msg('Storage is full. This find was not saved. Free up browser storage and try again.')}
 selected=f.i;g=next;render()
 }
 modal.close()
 msg(f.points?cats[f.cat]+' · Saved for '+f.points+(f.points===1?' point':' points'):'Saved for 0 points. Tap Edit in Field notes to identify it.')
}
function confirmStart(){
 if(g.teams.length>1)return remote('start')
 pop('Start without friends?',`<p>Only you have joined. If you start now, nobody else can join this walk.</p><button class=primary onclick="modal.close()">Keep waiting</button><button class=link onclick="modal.close();remote('start')">Start alone</button>`)
}
function finish(){pop('Finish this walk?','<p>Scoring will close for everyone.</p><button class=primary onclick="endGame()">Finish now</button>')}
async function endGame(){if(g.code){if(!await remote('finish'))return}else{g.end=Date.now();persist()}modal.close()}
function leave(){
 if(!over()&&g.owner&&g.end)return msg('Finish the group walk before leaving.')
 if(!over())return pop('Leave this walk?','<p>You may not be able to rejoin. If you are hosting, the group cannot start without you.</p><button class=primary onclick="archive()">Leave now</button>')
 archive()
}
function archive(){
 if(busy)return msg('Wait for sync to finish.')
 if(!g)return
 try{
 if(g.end){
 const ended=Math.min(g.end,g.code?g.now:Date.now())
 const walk={started:g.started,ended,minutes:g.minutes,teams:g.teams,group:!!g.code,
 partial:!!g.code&&(g.expired||g.now<g.end),finds:g.finds.map(f=>({...f,team:g.teams[f.i]}))}
 const next=[walk,...walks]
 saveCollection('walks',next)
 walks=next
 }
 put('current',null)
 }catch{return msg('Could not save your walk. Free up browser storage and try again.')}
 g=null;modal.close();step=1;walkCode=invite();mode=online?(walkCode?2:null):0;names=[''];home()
}
if(online)window.addEventListener('hashchange',()=>{
 if(!invite())return
 if(g)return msg('Finish or leave your current walk first.')
 walkCode=invite();choose(2)
})
render();setInterval(clock,1000)
async function poll(){if(g?.code&&!g.expired&&!atIntro&&!document.hidden&&!busy&&(!over()||!g.final)){
 if(await remote('read')){if(g.end&&g.now>=g.end){g.final=true;put('current',g)}}else if($('sync'))$('sync').textContent='Reconnecting…'
}}
let lastRead=0
setInterval(()=>{
 if(Date.now()-lastRead>=(g?.end?30000:8000)){lastRead=Date.now();poll()}
},1000)
if(online&&document.addEventListener)document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})
poll()
if(hosted&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})

// Account journals are separate from guest data and from the live multiplayer room.

const accountKey=id=>'account-'+id
const guestJournal=()=>({friends:load('friends',[]),walks:load('walks',[]),history:load('history',[])})
function showCollection(data){
 pals=data.friends
 walks=data.walks
 historyList=data.history
}
function mergeJournals(local,remote,removed=[]){
 const unique=(items,id)=>Array.from(new Map(items.map(item=>[id(item),item])).values())
 return {
  friends:unique([...remote.friends,...local.friends],n=>n.toLowerCase()).filter(n=>!removed.includes(n.toLowerCase())),
  walks:unique([...remote.walks,...local.walks],w=>JSON.stringify([w.started,w.ended,w.teams,w.finds.map(f=>f.id)])).sort((a,b)=>b.ended-a.ended),
  history:unique([...remote.history,...local.history],f=>f.id)
 }
}
async function accountRequest(action,fields={}){
 const res=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...fields}),signal:AbortSignal.timeout(15000)})
 const data=await res.json()
 if(!res.ok)throw new Error(data.error||'Could not reach your account.')
 return data
}
function saveCollection(key,value){
 if(!account)return put(key,value)
 const snapshot={friends:pals,walks,history:historyList,[key]:value}
 const removed=key==='friends'?[...new Set([...account.removed,...account.journal.friends.map(n=>n.toLowerCase())])].filter(n=>!value.some(v=>v.toLowerCase()===n)):account.removed
 // Only upload newly added names so an older device cannot undo a remote deletion.
 const added=snapshot.friends.filter(n=>!account.added||account.added.includes(n)||!account.journal.friends.includes(n))
 const next={...account,journal:snapshot,removed,added,dirty:true}
 put(accountKey(account.accountId),next)
 account=next
 accountMessage='Saved on this device. Sync pending.'
 queueMicrotask(()=>syncAccount())
}
function accountPanel(){
 if(!account)return '<div class="google-button"></div><small>Sync saved walks and friends across devices. Photos stay here.</small>'
 const guest=guestJournal()
 return `<strong>${esc(account.email)}</strong><br><small>Photos stay on this device.</small>
 <div><button class="link" onclick="syncAccount(true)">Sync now</button>
 <button class="link" onclick="signOut()">Sign out</button></div>
 ${guest.friends.length||guest.walks.length||guest.history.length?'<button onclick="importGuest()">Copy guest walks and friends to this account</button>':''}`
}
function paintAccount(){
 if(!googleReady&&!account){if(typeof document.querySelectorAll==='function')for(const el of document.querySelectorAll('.account'))el.hidden=true;return}
 for(const el of document.querySelectorAll('.account')){
  el.hidden=false
  el.innerHTML=accountPanel()+'<div role="status" class="account-status"></div>'
  if(!account)google.accounts.id.renderButton(el.querySelector('.google-button'),{theme:'outline',size:'large',text:'continue_with',width:Math.min(300,window.innerWidth-72)})
 }
 for(const el of document.querySelectorAll('.account-status'))el.textContent=accountMessage
 if(!g)$('enter').textContent=account?'Get started':'Continue as guest'
}
function importGuest(){
 if(!account||accountBusy)return
 pop('Copy guest journal?',`<p>Copy this browser’s guest walks, discoveries and friend nicknames to ${esc(account.email)}? Your guest copy will remain on this device. Photos stay here.</p><button class="primary" onclick="confirmImport()">Copy to my account</button>${backButton('journal()')}`)
}
function confirmImport(){
 if(!account||accountBusy)return
 const guest=guestJournal()
 const merged=mergeJournals(guest,account.journal)
 const added=[...new Set([...(account.added??account.journal.friends),...guest.friends])]
 const next={...account,journal:merged,added,dirty:true,removed:account.removed.filter(n=>!merged.friends.some(v=>v.toLowerCase()===n))}
 try{put(accountKey(account.accountId),next)}catch{return msg('Browser storage is full. Nothing was copied.')}
 account=next
 showCollection(merged)
 journal()
 syncAccount()
}
async function syncAccount(refresh=false){
 if(!account||accountBusy||(!account.dirty&&!refresh))return
 accountBusy=true
 try{
  const remote=await accountRequest('status')
  if(remote.accountId!==account.accountId)throw Error('Sign in again to sync this account.')
  const current=account
  const pending={...current.journal,friends:current.added??current.journal.friends}
  const synced=current.dirty?mergeJournals(pending,remote.journal,current.removed):remote.journal
  if(current.dirty)await accountRequest('save',{accountId:current.accountId,version:remote.version,journal:synced})
  if(account===current){
   const next={...current,journal:synced,dirty:false,removed:[],added:[]}
   put(accountKey(next.accountId),next)
   account=next
   showCollection(synced)
   accountMessage='Journal and friends synced.'
   if(modal.open&&modal.querySelector('.account'))journal()
  }else queueMicrotask(()=>syncAccount())
 }catch(e){accountMessage='Sync paused. '+e.message}
 finally{accountBusy=false;paintAccount()}
}
async function enterAccount(credential){
 if(accountBusy)return
 accountBusy=true
 try{
  const result=await accountRequest(credential?'login':'status',credential?{credential}:{})
  if(result.accountId){
   const cached=load(accountKey(result.accountId),null)
   account=cached?.dirty?cached:{accountId:result.accountId,email:result.email,journal:result.journal,removed:[],added:[],dirty:false}
   showCollection(account.journal)
   accountMessage=account.dirty?'Sync pending.':'Journal and friends synced.'
   if(modal.open&&modal.querySelector('.account'))journal()
   if(credential&&atIntro){resumeWalk();if(guestJournal().friends.length||guestJournal().walks.length||guestJournal().history.length)journal()}
  }
  if(!googleReady&&result.clientId){
   const script=document.createElement('script')
   script.src='https://accounts.google.com/gsi/client'
   script.onload=()=>{
    google.accounts.id.initialize({client_id:result.clientId,callback:response=>enterAccount(response.credential)})
    googleReady=true
    paintAccount()
   }
   script.onerror=()=>{if(!account)msg('Google sign-in could not load. You can still play as a guest.')}
   document.head.append(script)
  }
 }catch(e){if(credential)accountMessage='Sign-in failed. '+e.message}
 finally{accountBusy=false;paintAccount();if(account?.dirty)syncAccount()}
}
async function signOut(){
 if(!account)return
 if(accountBusy)return msg('Please wait for sync to finish, then sign out.')
 accountBusy=true
 try{
  await accountRequest('logout')
  if(googleReady)google.accounts.id.disableAutoSelect()
  if(!account.dirty)localStorage.removeItem('woods-'+accountKey(account.accountId))
  account=null
  accountMessage=''
  showCollection(guestJournal())
  if(modal.open)journal()
  paintAccount()
 }catch{msg('Sign-out failed. Check your connection and try again.')}
 finally{accountBusy=false}
}
if(!vercelGame&&document.querySelector)document.querySelector('.privacy')?.remove()
if(vercelGame&&typeof fetch==='function'){
 enterAccount()
 window.addEventListener('online',()=>syncAccount(true))
}
