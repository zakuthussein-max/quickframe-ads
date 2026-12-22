(function () {
  const form = document.getElementById('request-form');
  if (!form) return;
  const status = form.querySelector('.form__status');
  form.noValidate = true; // the messages below replace the browser's own

  const messages = {
    name: 'Enter your name.',
    email: 'Enter your email address, like name@yourshop.co.uk.',
    link: 'Enter the product page address, like yourshop.co.uk/products/…',
  };

  // People type shop addresses without https://. Add it so type="url" accepts them.
  const link = form.elements.link;
  function normaliseLink() {
    const v = link.value.trim();
    if (v && !/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) link.value = 'https://' + v;
  }
  link.addEventListener('blur', normaliseLink);

  function isValid(input) {
    const v = input.value.trim();
    if (input.required && !v) return false;
    if (input.name === 'link' && v) {
      try {
        const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : 'https://' + v);
        return /^https?:$/.test(u.protocol) && u.hostname.includes('.');
      } catch (e) { return false; }
    }
    return input.checkValidity();
  }

  function showError(input, show) {
    const err = document.getElementById(input.id + '-error');
    if (!err) return;
    input.setAttribute('aria-invalid', show ? 'true' : 'false');
    err.textContent = show ? messages[input.name] : '';
    err.hidden = !show;
  }

  const required = Array.from(form.querySelectorAll('[required]'));
  required.forEach((input) => {
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true' && isValid(input)) showError(input, false);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    status.textContent = '';
    let first = null;
    required.forEach((input) => {
      const ok = isValid(input);
      showError(input, !ok);
      if (!ok && !first) first = input;
    });
    if (first) { first.focus(); return; }
    normaliseLink();

    const name = form.elements.name.value.trim().split(/\s+/)[0];
    const email = form.elements.email.value.trim();
    const endpoint = form.dataset.endpoint;

    if (!endpoint) {
      status.innerHTML = '';
      const a = document.createElement('p');
      a.textContent = 'Local preview: nothing was sent from this copy of the page.';
      const b = document.createElement('p');
      b.className = 'muted';
      b.textContent = 'On the live site the message will read: “Thanks, ' + name + '. Your request is in. We’ll reply to ' + email + ' to agree when your mockup will be ready.”';
      status.append(a, b);
      status.focus();
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Sending…';
    fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then((r) => r.json().then((j) => ({ ok: r.ok && String(j.success) === 'true' })))
      .then((r) => {
        if (r.ok) {
          status.textContent = 'Thanks, ' + name + '. Your request is in. We’ll reply to ' + email + ' to agree when your mockup will be ready.';
          form.reset();
        } else {
          status.textContent = 'That didn’t go through. Please try again, or email quickframe-ads@foundable.app.';
        }
      })
      .catch(() => { status.textContent = 'That didn’t go through. Please try again, or email quickframe-ads@foundable.app.'; })
      .finally(() => { button.disabled = false; button.textContent = label; status.focus(); });
  });
})();


const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const works = all('.work'), pair = $('#pair'), strip = $('.pair');
const titleOf = item => item.querySelector('strong').textContent;
const pad = n => String(n).padStart(2,'0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover:hover) and (pointer:fine)');
const single = matchMedia('(max-width:620px), (max-height:500px)');
let hero = 0, current = 0, collection = works, galleryTake = 0;

// Every ad exists at 1080 and 720 wide; the browser picks the one it needs.
function setAd(img, file) {
  img.srcset = file.replace('.webp','-720.webp')+' 720w, '+file+' 1080w';
  img.src = file;
}
const fileOf = (item, take) => (take ? item : item.querySelector('img')).getAttribute(take ? 'href' : 'src');
function animate(el, frames, duration=350) {
  if (!reduced.matches) el.animate(frames,{duration,easing:'cubic-bezier(.2,.7,.2,1)'});
}
function selectButton(buttons, index) {
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
}

// The thumbnails and both gallery views share the same campaigns.
works.forEach((item,i)=>{
  const button = document.createElement('button'), thumb = new Image(96,120);
  thumb.src = fileOf(item,0).replace('.webp','-thumb.webp');
  thumb.alt = '';
  button.setAttribute('aria-label','Show '+titleOf(item));
  button.setAttribute('aria-pressed',i===0);
  button.append(thumb);
  button.onclick = ()=>feature(i);
  $('.roll').append(button);
  const alt = new Image();
  alt.loading='lazy';
  alt.sizes=item.querySelector('img').sizes;
  setAd(alt,fileOf(item,1));
  alt.alt=item.dataset.second;
  alt.setAttribute('aria-hidden','true');
  item.querySelector('.print').append(alt);
});
function feature(index) {
  const direction = Math.sign(index-hero);
  if(!direction) return;
  hero = (index + works.length) % works.length;
  const item = works[hero], title = titleOf(item);
  setAd($('#behind'),fileOf(item,1));
  setAd($('#front img'),fileOf(item,0));
  $('#front img').alt = item.querySelector('img').alt;
  $('#front').setAttribute('aria-label','View both ads for '+title);
  $('#count').textContent = title+', '+(hero+1)+' of '+works.length;
  selectButton(all('.roll button'),hero);
  animate($('.deck'),[{transform:'translateX('+direction*24+'px) rotate('+direction*3+'deg)'},{transform:'none'}]);
}
$('.showcase .prev').onclick = () => feature(hero-1);
$('.showcase .next').onclick = () => feature(hero+1);
$('.showcase').onkeydown = e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  feature(hero+(e.key==='ArrowRight'?1:-1));
  if(e.target.closest('.roll')) all('.roll button')[hero].focus();
};
const deck=$('.deck');
let start, swiped=false;
deck.onpointerdown = e=>{
  swiped=false;
  start=e.isPrimary && e.pointerType!=='mouse'?[e.clientX,e.clientY]:null;
};
deck.onpointercancel=()=>{start=null};
deck.onpointerup=e=>{
  if(!start) return;
  const dx=e.clientX-start[0], dy=e.clientY-start[1];
  start=null;
  if(Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)*1.5){
    swiped=true;
    feature(hero-Math.sign(dx));
  }
};

function showTake(i, smooth=false) {
  selectButton(all('#pair .takes button'),i);
  const left = single.matches && i ? strip.scrollWidth-strip.clientWidth : 0;
  strip.scrollTo({left,top:0,behavior:smooth && !reduced.matches?'smooth':'instant'});
}
all('#pair .takes button').forEach((button,i)=>button.onclick=()=>showTake(i,true));
strip.onscroll=()=>{
  if(single.matches) selectButton(all('#pair .takes button'),Number(strip.scrollLeft>strip.clientWidth/2));
};
window.addEventListener('resize',()=>{
  if(pair.open) showTake(Number($('#pair .takes button:last-child').getAttribute('aria-pressed')==='true'));
});
function compare(index,take=0) {
  current = (index+collection.length)%collection.length;
  const item = collection[current], [first,second] = all('.pair img');
  first.src = item.querySelector('img').src;
  first.alt = item.querySelector('img').alt;
  second.src = item.href;
  second.alt = item.dataset.second;
  $('#pair-title').textContent = titleOf(item);
  $('#pair-count').textContent = pad(current+1)+' / '+pad(collection.length);
  all('#pair .controls button').forEach(b=>b.disabled=collection.length===1);
  if (!pair.open) pair.showModal();
  showTake(take);
  animate(strip,[{clipPath:'inset(0 0 9%)'},{clipPath:'inset(0)'}],280);
}
$('#front').onclick = e=>{
  if(swiped && e.detail) return;
  collection=works;
  compare(hero);
};
works.forEach(item=>item.onclick=e=>{
  if (e.ctrlKey || e.metaKey || e.shiftKey || !pair.showModal) return;
  e.preventDefault();
  collection=works.filter(w=>!w.hidden);
  compare(collection.indexOf(item),galleryTake);
});
function changePair(step){
  const take=Number($('#pair .takes button:last-child').getAttribute('aria-pressed')==='true');
  compare(current+step,take);
}
$('#pair .next').onclick=()=>changePair(1);
$('#pair .prev').onclick=()=>changePair(-1);
$('.close').onclick=()=>pair.close();
pair.onclick=e=>{
  const r=pair.getBoundingClientRect();
  if(e.target===pair && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) pair.close();
};
pair.onkeydown=e=>{
  if(!['ArrowRight','ArrowLeft'].includes(e.key)) return;
  e.preventDefault();
  if(single.matches) showTake(Number(e.key==='ArrowRight'),true);
  else if(collection.length>1) compare(current+(e.key==='ArrowRight'?1:-1));
};
const filters=all('.filters button'), category=$('#category');
function filter(index) {
  selectButton(filters,index);
  category.selectedIndex=index;
  works.forEach(w=>{
    w.hidden=index!==0 && filters[index].textContent!==w.dataset.category;
    if(!w.hidden) animate(w.querySelector('.print'),[{clipPath:'inset(0 0 12%)'},{clipPath:'inset(0)'}]);
  });
  $('.pitch').hidden=index!==0;
  updateHeader();
}
filters.forEach((btn,i)=>{
  category.add(new Option(i===0?'All products':btn.textContent));
  btn.onclick=()=>filter(i);
});
category.onchange=()=>filter(category.selectedIndex);
category.hidden=false;
$('.toolbar .takes').hidden=false;
const views=all('.toolbar .takes button');
views.forEach((btn,i)=>btn.onclick=()=>{
  galleryTake=i;
  selectButton(views,i);
  $('.works').classList.toggle('alternate',i===1);
  works.forEach(w=>w.querySelectorAll('img').forEach((img,j)=>img.setAttribute('aria-hidden',j!==i)));
});
all('.player').forEach(player=>{
  const video=player.querySelector('video'), play=player.querySelector('button');
  video.controls=false;
  play.onclick=()=>{video.controls=true; video.focus({preventScroll:true}); video.play().catch(()=>{play.hidden=true});};
  video.onplay=()=>{
    play.hidden=true;
    all('video').forEach(v=>{if (v!==video) v.pause()});
  };
  video.onended=()=>{video.currentTime=0;video.controls=false;play.hidden=false};
  new IntersectionObserver(entries=>{if(!entries[0].isIntersecting) video.pause()}).observe(player);
});
const toggle=$('#toggle');
function menu(isOpen){
  toggle.setAttribute('aria-expanded',isOpen);
  $('#menu').classList.toggle('open',isOpen);
  if(isOpen) animate($('#menu'),[{clipPath:'inset(0 0 100%)'},{clipPath:'inset(0)'}],260);
}
toggle.onclick=()=>{
  const opening=toggle.getAttribute('aria-expanded')!=='true';
  menu(opening);
  if(opening) $('#menu a').focus({preventScroll:true});
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('#menu').classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin',e=>{
  if(!e.target.closest('header') && $('#menu').classList.contains('open')) menu(false);
});
matchMedia('(max-width:800px)').addEventListener('change',()=>menu(false));
let ctx;
const sound=$('#sound');
sound.onclick=()=>{
  const on=sound.getAttribute('aria-pressed')!=='true';
  if(on) {
    try {ctx ??= new AudioContext();ctx.resume()} catch {sound.hidden=true;return}
  }
  sound.setAttribute('aria-pressed',on);
};
document.addEventListener('click',e=>{
  if(!toggle.contains(e.target) && $('#menu').classList.contains('open')) menu(false);
  const target=e.target.closest('a,button,summary');
  if(!target || sound.getAttribute('aria-pressed')!=='true' || !ctx) return;
  const t=ctx.currentTime, o=ctx.createOscillator(), g=ctx.createGain();
  o.frequency.setValueAtTime(760,t);
  o.frequency.exponentialRampToValueAtTime(350,t+.055);
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(.034,t+.005);
  g.gain.exponentialRampToValueAtTime(.0001,t+.067);
  o.connect(g).connect(ctx.destination);o.start();o.stop(t+.07);
});
// Tie movement to the physical prints and the primary call to action.
function respond(el,xName,yName,rangeX,rangeY,unit){
  const clear=()=>{
    el.style.removeProperty(xName);
    el.style.removeProperty(yName);
  };
  el.onpointermove=e=>{
    if(!fine.matches || reduced.matches || e.pointerType==='touch') return;
    const r=el.getBoundingClientRect();
    el.style.setProperty(xName,((e.clientX-r.left)/r.width-.5)*rangeX+unit);
    el.style.setProperty(yName,((e.clientY-r.top)/r.height-.5)*rangeY+unit);
  };
  el.onpointerleave=el.onpointercancel=clear;
  reduced.addEventListener('change',clear);
}
respond(deck,'--ry','--rx',11,-9,'deg');
respond($('[data-magnetic]'),'--x','--y',12,8,'px');

const header=$('header'), up=$('.up');
const sections=all('nav a').map(link=>({link,section:$(link.hash)}));
function updateHeader(){
  const y=window.scrollY, length=document.documentElement.scrollHeight-innerHeight;
  const active=sections.find(({section})=>{
    const r=section.getBoundingClientRect();
    return r.top<=100 && r.bottom>100;
  });
  header.classList.toggle('compact',y>60);
  header.style.setProperty('--progress',Math.max(0,Math.min(1,y/(length||1))));
  up.hidden=y<innerHeight || length-y<160;
  sections.forEach(({link})=>{
    if(active?.link===link) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',updateHeader,{passive:true});
window.addEventListener('resize',updateHeader);
new ResizeObserver(updateHeader).observe(document.body);
updateHeader();

// Each print slides a short distance out of its frame on first viewing.
const reveal=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting) return;
  reveal.unobserve(target);
  animate(target,[{clipPath:'inset(0 0 16%)',transform:'translateY(12px)'},{clipPath:'inset(0)',transform:'none'}],460);
}));
all('.print,.player').forEach(el=>reveal.observe(el));
all('details').forEach(d=>d.ontoggle=()=>{
  if(d.open) animate(d.querySelector('p'),[{transform:'translateY(-5px)'},{transform:'none'}],240);
});
