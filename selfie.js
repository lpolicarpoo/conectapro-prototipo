/* Selfie em vídeo de 5 s com prova de movimento.
   O rosto é analisado no próprio aparelho; só o vídeo e uma foto vão para a pasta privada da conta. */
(()=>{
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const SECS=5,TURN=.2,FRONT=.07,wait=ms=>new Promise(r=>setTimeout(r,ms));
const VIRTUAL=/virtual|\b(obs|snap|camo|ndi)\b|manycam|snap ?camera|xsplit|droidcam|iriun|epoccam|mmhmm|fake/i;
let lmP;
const loadLM=()=>lmP||(lmP=(async()=>{const v=await import(MP+'/vision_bundle.mjs');const fs=await v.FilesetResolver.forVisionTasks(MP+'/wasm');
 return v.FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'VIDEO',numFaces:2})})().catch(e=>{lmP=null;throw e}));
// Posição do nariz entre as bochechas: 0 de frente, positivo = a pessoa virou para a esquerda dela. Foto plana inclinada quase não muda esse valor.
const yaw=l=>{const a=l[234].x,b=l[454].x;return (l[1].x-a)/((b-a)||1e-6)-.5};
const size=l=>Math.hypot(l[10].x-l[152].x,l[10].y-l[152].y);

// Abertura dos olhos (altura ÷ largura): fechado fica perto de 0,05; aberto, acima de 0,18.
const eyes=(l,r)=>{const e=(a,b,c,d)=>Math.abs(l[a].y-l[b].y)*r/(Math.abs(l[c].x-l[d].x)||1e-6);return Math.max(e(159,145,33,133),e(386,374,362,263))};
const EYE=.12;
// Foto de perfil: acha os rostos na imagem, no próprio aparelho.
let imP;window.findFaces=async c=>{imP=imP||(async()=>{const v=await import(MP+'/vision_bundle.mjs');const fs=await v.FilesetResolver.forVisionTasks(MP+'/wasm');return v.FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'IMAGE',numFaces:3})})().catch(e=>{imP=null;throw e});return (await imP).detect(c).faceLandmarks.map(l=>{const X=l.map(p=>p.x),Y=l.map(p=>p.y),x=Math.min(...X),y=Math.min(...Y);return {x,y,w:Math.max(...X)-x,h:Math.max(...Y)-y}})};
window.openSelfie=({sb,uid,gps,areaName,errMsg,done})=>{
 const el=document.createElement('div');el.className='sfx';el.setAttribute('role','dialog');el.setAttribute('aria-label','Selfie em vídeo');document.body.appendChild(el);
 let stream,closed=false,video;
 const stop=()=>{if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
 const close=()=>{closed=true;stop();document.removeEventListener('visibilitychange',hid);el.remove()};
 const hid=()=>{if(document.hidden&&stream){stop();intro('A gravação parou porque o app saiu da tela. Comece de novo.')}};document.addEventListener('visibilitychange',hid);
 const $=q=>el.querySelector(q);
 function page(html){el.innerHTML='<button class="sfx-x" aria-label="Fechar">✕</button>'+html;$('.sfx-x').onclick=close}
 function intro(err){page('<div class="sfx-in"><h2>Selfie em vídeo</h2><p>São 5 segundos. O app vai pedir para você virar o rosto para os dois lados.</p><ul><li>Fique em um lugar iluminado, sem óculos escuros nem boné</li><li>Só a câmera ao vivo vale: não dá para usar vídeo ou foto da galeria</li><li>A selfie recebe data e hora, e o local se você permitir. O perfil mostra a data por 30 dias</li></ul><label class="sfx-ok"><input type="checkbox" id="sfOk"><span>Autorizo gravar um vídeo de 5 segundos do meu rosto e, se eu permitir, minha região aproximada, para mostrar que há uma pessoa real nesta conta. É opcional e não prova minha identidade. O vídeo fica em pasta privada. O perfil mostra só que a selfie foi feita e a data.</span></label><p class="sfx-err" role="alert"></p><button class="btn g" id="sfGo" disabled>Abrir câmera</button></div>');
  $('.sfx-err').textContent=err||'';$('#sfOk').onchange=e=>$('#sfGo').disabled=!e.target.checked;$('#sfGo').onclick=start}
 const say=(t,k)=>{const p=$('#sfSay');if(p&&p.textContent!==t)p.textContent=t;const a=$('#sfArrow');if(a)a.className='sfx-arrow '+(k||'')};

 async function start(){
  const b=$('#sfGo');b.disabled=true;b.textContent='Preparando...';
  if(!navigator.mediaDevices||!window.MediaRecorder){intro('Este navegador não grava vídeo. Use o Chrome no Android ou o Safari no iPhone, atualizados.');return}
  const loading=loadLM();loading.catch(()=>{});
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false})}
  catch(e){intro(e.name==='NotAllowedError'?(/ConectaProAndroid/.test(navigator.userAgent)?'A câmera está bloqueada. Abra Configurações › Apps › ConectaPro › Permissões › Câmera › Permitir. Depois tente de novo.':/Android/i.test(navigator.userAgent)?'A câmera está bloqueada. No Chrome, toque no ícone à esquerda do endereço › Permissões › Câmera › Permitir. Depois tente de novo.':/ConectaProApp/.test(navigator.userAgent)?'A câmera está bloqueada. No iPhone: Ajustes › Apps › ConectaPro › ative Câmera. Depois tente de novo.':'A câmera está bloqueada. No iPhone: Ajustes › Apps › Safari › Câmera › Permitir. Depois tente de novo.'):'Não encontrei uma câmera disponível neste aparelho.');return}
  if(closed){stop();return}
  const track=stream.getVideoTracks()[0];
  if(VIRTUAL.test(track.label)){stop();intro('Detectei uma câmera virtual ou com filtro ('+track.label+'). Use a câmera do aparelho.');return}
  page('<div class="sfx-cam"><video playsinline muted autoplay></video><svg viewBox="0 0 100 130" aria-hidden="true"><ellipse cx="50" cy="60" rx="34" ry="46"/></svg><div class="sfx-arrow" id="sfArrow"></div><div class="sfx-bar"><i id="sfBar"></i></div></div><p id="sfSay" class="sfx-say" aria-live="assertive">Abrindo a câmera...</p>');
  video=$('video');video.srcObject=stream;
  try{await video.play()}catch(e){}
  let pos=null;say('Pegando sua localização...');
  try{pos=await gps()}catch(e){}// sem local, a selfie vale do mesmo jeito
  let lm;say('Carregando a análise do rosto...');
  try{lm=await loading}catch(e){stop();intro('Não consegui carregar a análise do rosto. Confira sua internet e tente de novo.');return}
  if(closed)return;
  const place=pos?await areaName(pos.lat,pos.lng):'Local não informado';
  for(;;){const r=await attempt(lm,track,pos,place);if(closed||!stream)return;if(r.ok){finished(r.data);return}if(r.fatal){stop();intro(r.msg);return}
   if(!await again(r.msg))return}
 }
 const again=msg=>new Promise(ok=>{say(msg);const b=document.createElement('button');b.className='btn g sfx-again';b.textContent='Tentar de novo';b.onclick=()=>{b.remove();ok(!closed&&!!stream)};el.appendChild(b)});

 let lastT=-1,ts=0;
 const read=lm=>{if(video.readyState<2||video.currentTime===lastT)return null;lastT=video.currentTime;ts=Math.max(ts+1,performance.now());const f=lm.detectForVideo(video,ts).faceLandmarks;return {n:f.length,y:f.length?yaw(f[0]):0,s:f.length?size(f[0]):0,e:f.length?eyes(f[0],video.videoHeight/video.videoWidth):0}};
 const frame=()=>new Promise(r=>requestAnimationFrame(r));

 async function attempt(lm,track,pos,place){
  // 1. rosto parado de frente por 0,7 s
  let since=0;const t0=performance.now();$('#sfBar').style.width='0';
  for(;;){await frame();if(closed||!stream)return {};if(performance.now()-t0>45000)return {msg:'Não consegui ver seu rosto direito. Procure mais luz e tente de novo.'};
   const f=read(lm);if(!f)continue;
   const m=!f.n?'Coloque o rosto no oval':f.n>1?'Só você pode aparecer na câmera':f.s<.32?'Chegue mais perto':f.s>.85?'Afaste um pouco':Math.abs(f.y)>FRONT?'Olhe de frente para a câmera':f.e<EYE?'Abra bem os olhos':'';
   if(m){since=0;say(m);continue}say('Isso, fique assim...');since=since||performance.now();if(performance.now()-since>700)break}
  // 2. desafio sorteado no servidor
  const ch=await sb.rpc('start_selfie');if(ch.error)return {fatal:true,msg:errMsg(ch.error)};
  const {id,moves}=ch.data,now=new Date(ch.data.now);
  const shot=await photo(now,place);
  // 3. grava 5 s conferindo o movimento
  const type=['video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'',chunks=[];
  let rec;try{rec=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),videoBitsPerSecond:1500000})}catch(e){return {fatal:true,msg:'Este aparelho não conseguiu gravar o vídeo.'}}
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};const ended=new Promise(r=>rec.onstop=r);rec.start(500);
  const st=performance.now();let seen=0,face=0,many=0,open=0,step=0,jump=0,prev=null;const peak={esquerda:0,direita:0},at=[];let bad='';
  for(;;){await frame();if(closed||!stream)return {};const t=(performance.now()-st)/1000;if(t>=SECS)break;$('#sfBar').style.width=(t/SECS*100)+'%';
   if(step<2)say('Vire o rosto para a '+moves[step].toUpperCase(),moves[step]);else say('Agora olhe de frente');
   const f=read(lm);if(!f)continue;seen++;if(f.n>1)many++;if(!f.n)continue;face++;if(f.e>=EYE)open++;
   if(prev!==null&&Math.abs(f.y-prev)>.3)jump++;prev=f.y;
   peak.esquerda=Math.max(peak.esquerda,f.y);peak.direita=Math.max(peak.direita,-f.y);
   if(step<2&&(moves[step]==='esquerda'?f.y:-f.y)>TURN){at.push(+t.toFixed(2));step++}}
  rec.stop();await ended;$('#sfBar').style.width='100%';
  if(seen<15)bad='O vídeo ficou travado. Feche outros apps e tente de novo.';
  else if(many>2)bad='Apareceu mais de uma pessoa. Grave só você.';
  else if(face/seen<.75)bad='Seu rosto saiu da câmera. Vire só um pouco, sem sair do oval.';
  else if(open/face<.5)bad='Mantenha os olhos abertos durante o vídeo.';
  else if(jump>2)bad='A imagem deu saltos. Desligue filtros ou efeitos de vídeo e tente de novo.';
  else if(step<2)bad='Não vi o movimento para a '+moves[step]+'. Siga a seta na tela.';
  if(bad)return {msg:bad};
  // 4. envia e o servidor carimba
  say('Enviando com segurança...');
  const mime=(rec.mimeType||type||'video/mp4').split(';')[0],ext=mime==='video/webm'?'webm':'mp4',base=uid+'/'+id,bk=sb.storage.from('selfies');
  const up=await Promise.all([bk.upload(base+'.'+ext,new Blob(chunks,{type:mime}),{contentType:mime}),bk.upload(base+'.jpg',shot,{contentType:'image/jpeg'})]);
  const ue=up.find(x=>x.error);if(ue)return {msg:'O envio falhou. Confira a internet e tente de novo.'};
  const r=await sb.rpc('finish_selfie',{p_id:id,p_ext:ext,p_lat:pos&&pos.lat,p_lng:pos&&pos.lng,p_place:place,p_signals:{moves,at,left:+peak.esquerda.toFixed(3),right:+peak.direita.toFixed(3),frames:seen,face,open}});
  if(r.error)return {msg:errMsg(r.error)};
  return {ok:true,data:{...r.data,shot:URL.createObjectURL(shot)}};
 }
 const photo=(now,place)=>new Promise(ok=>{const c=document.createElement('canvas'),w=c.width=video.videoWidth,h=c.height=video.videoHeight,x=c.getContext('2d');x.drawImage(video,0,0,w,h);
  const f=Math.round(Math.min(w,h)/20);x.fillStyle='rgba(13,47,96,.78)';x.fillRect(0,h-f*3.4,w,f*3.4);x.fillStyle='#fff';x.font='700 '+f+'px sans-serif';x.fillText(selfieDate(now),f*.7,h-f*2);x.font=Math.round(f*.85)+'px sans-serif';x.fillText(place,f*.7,h-f*.7,w-f*1.4);c.toBlob(ok,'image/jpeg',.88)});
 function finished(d){stop();page('<div class="sfx-in" style="text-align:center"><h2>Selfie aprovada</h2><img alt="Sua selfie com data e hora" src="'+d.shot+'"><p><b>'+selfieDate(d.taken_at)+'</b><br><span id="sfPl"></span></p><p>Vale até '+selfieDate(d.valid_until).slice(0,10)+'. Depois disso o app pede uma nova.</p><button class="btn g" id="sfEnd">Concluir</button></div>');$('#sfPl').textContent=d.place;$('#sfEnd').onclick=()=>{close();done(d)}}
 intro();
};
window.selfieDate=d=>new Date(d).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',',' às');
})();
