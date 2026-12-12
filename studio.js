(function () {
  const form = document.getElementById('request-form');
  if (!form) return;
  const status = form.querySelector('.form__status');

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
    button.disabled = true;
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
      .finally(() => { button.disabled = false; status.focus(); });
  });
})();


const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const works = all('.work'), pair = $('#pair');
const pad = n => String(n).padStart(2,'0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let hero = 0, current = 0, collection = works;
function animate(el, frames, duration=350) {
  if (!reduced.matches) el.animate(frames,{duration,easing:'cubic-bezier(.2,.7,.2,1)'});
}
function feature(step) {
  hero = (hero + step + works.length) % works.length;
  const item = works[hero], title = item.querySelector('strong').textContent;
  $('#behind').src = item.href;
  $('#front img').src = item.querySelector('img').src;
  $('#front img').alt = item.querySelector('img').alt;
  $('#front').setAttribute('aria-label','View both ads for '+title);
  $('#count').textContent = pad(hero+1)+' / 05  ·  '+title;
  animate($('.deck'),[{opacity:.2,transform:'translateX('+step*22+'px) rotate(3deg)'},{opacity:1,transform:'none'}]);
}
$('.showcase .prev').onclick = () => feature(-1);
$('.showcase .next').onclick = () => feature(1);
function compare(index) {
  current = (index+collection.length)%collection.length;
  const item = collection[current], [first,second] = all('.pair img');
  first.src = item.querySelector('img').src;
  first.alt = item.querySelector('img').alt;
  second.src = item.href;
  second.alt = item.dataset.second;
  $('#pair-title').textContent = item.querySelector('strong').textContent;
  $('#pair-count').textContent = pad(current+1)+' / '+pad(collection.length);
  all('#pair .controls button').forEach(b=>b.disabled=collection.length===1);
  if (!pair.open) pair.showModal();
  $('.pair').scrollTop=0;
  animate($('.pair'),[{opacity:.3,transform:'translateY(8px)'},{opacity:1,transform:'none'}]);
}
$('#front').onclick = () => {collection=works;compare(hero)};
works.forEach(item=>item.onclick=e=>{
  if (e.ctrlKey || e.metaKey || e.shiftKey || !pair.showModal) return;
  e.preventDefault();
  collection=works.filter(w=>!w.hidden);
  compare(collection.indexOf(item));
});
$('#pair .next').onclick=()=>compare(current+1);
$('#pair .prev').onclick=()=>compare(current-1);
$('.close').onclick=()=>pair.close();
pair.onclick=e=>{if(e.target===pair) pair.close()};
pair.onkeydown=e=>{
  if(e.key==='ArrowRight') compare(current+1);
  if(e.key==='ArrowLeft') compare(current-1);
};
all('.filters button').forEach(btn=>btn.onclick=()=>{
  all('.filters button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
  works.forEach(w=>{
    w.hidden=btn.textContent!=='All' && btn.textContent!==w.dataset.category;
    if(!w.hidden) animate(w,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}]);
  });
  $('.pitch').hidden=btn.textContent!=='All';
});
all('.player').forEach(player=>{
  const video=player.querySelector('video'), play=player.querySelector('button');
  video.controls=false;
  play.onclick=()=>{video.controls=true; video.play().catch(()=>{play.hidden=true});};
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
}
toggle.onclick=()=>menu(toggle.getAttribute('aria-expanded')!=='true');
document.addEventListener('keydown',e=>{if(e.key==='Escape') menu(false)});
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
  if(!toggle.contains(e.target)) menu(false);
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
const reveal=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting) return;
  reveal.unobserve(target);
  animate(target,[{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],540);
}));
all('.block,.intro,.deck').forEach(el=>reveal.observe(el));
