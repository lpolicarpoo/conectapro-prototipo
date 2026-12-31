/* Foto do serviço: só câmera ao vivo, com data e hora do servidor e local conferido contra o pedido. */
(()=>{
const VIRTUAL=/virtual|\b(obs|snap|camo|ndi)\b|manycam|snap ?camera|xsplit|droidcam|iriun|epoccam|mmhmm|fake/i;
const where=()=>new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy}),no,{enableHighAccuracy:true,timeout:20000,maximumAge:0}):no({code:0}));
const NAME={cliente:'Serviço pronto',antes:'Antes do serviço',depois:'Depois do serviço'};
window.openServicePhoto=({sb,uid,request,title,kind,areaName,locErr,errMsg,done})=>{
 const el=document.createElement('div');el.className='sfx';el.setAttribute('role','dialog');el.setAttribute('aria-label','Foto do serviço');document.body.appendChild(el);
 let stream,closed=false,id,place,url;
 const $=q=>el.querySelector(q),stop=()=>{if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
 const close=()=>{closed=true;stop();if(url)URL.revokeObjectURL(url);document.removeEventListener('visibilitychange',hid);el.remove()};
 const hid=()=>{if(document.hidden&&stream){stop();intro('A câmera fechou porque o app saiu da tela. Comece de novo.')}};document.addEventListener('visibilitychange',hid);
 function page(html){el.innerHTML='<button class="sfx-x" aria-label="Fechar">✕</button>'+html;$('.sfx-x').onclick=close}
 function intro(err){page('<div class="sfx-in"><h2>'+NAME[kind]+'</h2><p id="ftT" style="font-weight:700;color:#fff"></p><ul><li>Ao tocar em Abrir câmera, o app lê a sua localização para confirmar que você está no local do serviço</li><li>Sem localização ou longe do local? Feche e use Encerrar sem estar no local</li><li>Tire a foto agora, com a câmera do app. Fotos da galeria não valem</li><li>Só você e a outra pessoa do serviço veem a foto. O suporte vê se houver contestação</li></ul><p class="sfx-err" role="alert"></p><button class="btn g" id="ftGo">Abrir câmera</button></div>');$('#ftT').textContent=title;$('.sfx-err').textContent=err||'';$('#ftGo').onclick=start}
 async function start(){
  const b=$('#ftGo');b.disabled=true;b.textContent='Conferindo o local...';$('.sfx-err').textContent='';
  if(!navigator.mediaDevices){intro('Este navegador não abre a câmera. Use o Chrome no Android ou o Safari no iPhone, atualizados.');return}
  let p;try{p=await where()}catch(e){if(!closed)intro('Precisamos confirmar que você está no local do serviço. '+locErr(e).replace(' Ou informe seu CEP.','').replace(' ou informe seu CEP',''));return}
  if(closed)return;place=await areaName(p.lat,p.lng);
  const r=await sb.rpc('start_service_photo',{p_request:request,p_kind:kind,p_lat:p.lat,p_lng:p.lng,p_acc:p.acc,p_place:place==='Minha região'?'':place});
  if(closed)return;if(r.error){intro(errMsg(r.error));return}id=r.data;camera()}
 async function camera(){
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false})}
  catch(e){if(!closed)intro(e.name==='NotAllowedError'?(/ConectaProAndroid/.test(navigator.userAgent)?'A câmera está bloqueada. Abra Configurações › Apps › ConectaPro › Permissões › Câmera › Permitir. Depois tente de novo.':/Android/i.test(navigator.userAgent)?'A câmera está bloqueada. No Chrome, toque no ícone à esquerda do endereço › Permissões › Câmera › Permitir. Depois tente de novo.':/ConectaProApp/.test(navigator.userAgent)?'A câmera está bloqueada. No iPhone: Ajustes › Apps › ConectaPro › ative Câmera. Depois tente de novo.':'A câmera está bloqueada. No iPhone: Ajustes › Apps › Safari › Câmera › Permitir. Depois tente de novo.'):'Não encontrei uma câmera disponível neste aparelho.');return}
  if(closed){stop();return}
  const label=stream.getVideoTracks()[0].label;if(VIRTUAL.test(label)){stop();intro('Detectei uma câmera virtual ('+label+'). Use a câmera do aparelho.');return}
  page('<div class="sfx-cam rear"><video playsinline muted autoplay></video></div><p class="sfx-say" id="ftSay">Enquadre o serviço e toque no botão</p><button class="shut" id="ftShot" aria-label="Tirar foto"></button>');
  const v=$('video');v.srcObject=stream;try{await v.play()}catch(e){}
  $('#ftShot').onclick=async()=>{if(v.readyState<2)return;const b=$('#ftShot');b.disabled=true;
   const k=Math.min(1,1600/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.round(v.videoWidth*k);c.height=Math.round(v.videoHeight*k);c.getContext('2d').drawImage(v,0,0,c.width,c.height);v.pause();$('#ftSay').textContent='Salvando...';
   const r=await sb.rpc('shoot_service_photo',{p_id:id});if(closed)return;if(r.error){stop();intro(errMsg(r.error));return}
   stop();c.toBlob(clean=>{stamp(c,r.data);c.toBlob(b=>preview(b,clean),'image/jpeg',.86)},'image/jpeg',.8)}}
 function stamp(c,t){const w=c.width,h=c.height,x=c.getContext('2d'),f=Math.round(Math.min(w,h)/22),H=f*5;x.fillStyle='rgba(13,47,96,.82)';x.fillRect(0,h-H,w,H);x.fillStyle='#fff';x.font='700 '+Math.round(f*1.15)+'px sans-serif';x.fillText(selfieDate(t),f*.8,h-H+f*1.6,w-f*1.6);x.font=f+'px sans-serif';x.fillText(place==='Minha região'?'Na região do pedido':place,f*.8,h-H+f*3,w-f*1.6);x.fillStyle='#9fe0b6';x.font='700 '+Math.round(f*.85)+'px sans-serif';x.fillText('ConectaPro · '+NAME[kind],f*.8,h-H+f*4.3,w-f*1.6)}
 function preview(blob,clean){if(closed)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(clean);
  page('<div class="sfx-in" style="text-align:center"><h2>Ficou boa?</h2><img alt="Foto do serviço" src="'+url+'"><p>Depois de enviar, não dá para trocar.</p><p class="sfx-err" role="alert"></p><button class="btn g" id="ftOk">Enviar foto</button><button class="btn o" id="ftNo" style="margin-top:8px">Tirar outra</button></div>');
  $('#ftNo').onclick=camera;
  $('#ftOk').onclick=async()=>{const a=$('#ftOk'),n=$('#ftNo');a.disabled=n.disabled=true;a.textContent='Enviando...';$('.sfx-err').textContent='';
   const fail=m=>{if(closed)return;a.disabled=false;a.textContent='Enviar foto';$('.sfx-err').textContent=m};
   const up=await sb.storage.from('servicos').upload(uid+'/'+id+'.jpg',blob,{contentType:'image/jpeg'});
   // "já existe" = o envio anterior chegou, mas a confirmação não
   if(up.error&&!/exists|duplicate/i.test(up.error.message)){if(/security|policy/i.test(up.error.message)){intro('O tempo para enviar a foto acabou. Tire de novo.');return}fail('O envio falhou. Confira a internet e tente de novo.');return}
   const r=await sb.rpc('finish_service_photo',{p_id:id});if(r.error){if(/acabou/.test(r.error.message)){if(!closed)intro(r.error.message);return}fail(errMsg(r.error));return}
   close();done(r.data)}}
 intro();
};
})();
