const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('.nav');if(toggle){toggle.addEventListener('click',()=>{nav.classList.toggle('open');toggle.setAttribute('aria-expanded',nav.classList.contains('open'));});}document.querySelectorAll('.nav a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
// El enlace de pago se configura desde la futura administración segura. Por defecto no redirige a un enlace inexistente.
const payment=document.getElementById('payment-link');payment?.addEventListener('click',e=>{if(payment.getAttribute('href')==='#aviso-confirmacion'){e.preventDefault();document.getElementById('aviso-confirmacion').scrollIntoView({behavior:'smooth'});}});
document.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{const s=d.querySelector('summary span');if(s)s.textContent=d.open?'−':'＋';}));
// Preview mode: mobile is selected by default. The site remains responsive on real devices.
const previewButtons=document.querySelectorAll('.preview-button');
function setPreview(mode){
  document.body.classList.toggle('preview-mobile',mode==='mobile');
  document.body.classList.toggle('preview-desktop',mode==='desktop');
  previewButtons.forEach(btn=>{
    const active=btn.dataset.preview===mode;
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-pressed',String(active));
  });
}
previewButtons.forEach(btn=>btn.addEventListener('click',()=>setPreview(btn.dataset.preview)));
setPreview('mobile');
