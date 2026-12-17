const site = window.SITE;
site.email = site.email.trim();
const links = site.links;
const escapeText = value => String(value).replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]));
const brandMarks = (platforms, className) => '<span class="brand-marks '+className+'" aria-hidden="true">'+platforms.map(platform => '<img class="brand-mark" src="img/brand-'+platform+(platform === 'google' ? '.png' : '.svg')+'" width="24" height="24" alt="" decoding="async">').join('')+'</span>';
const materialIcon = name => '<span class="material-icon material-'+name.replaceAll('_', '-')+'" aria-hidden="true"></span>';
const routes = {home:'index.html',google:'google.html',meta:'meta.html',creative:'creative.html',privacy:'privacy.html',terms:'terms.html',cookies:'cookies.html'};
for (const key of ['about','services','concepts','team','pricing','reviews','contact']) routes[key] = 'index.html#' + key;
const isMainPage = !document.body.dataset.pageTitle;
for (const anchor of document.querySelectorAll('a[href]')) {
  const href = anchor.getAttribute('href');
  const route = isMainPage && href.startsWith('#') ? 'index.html' + href : href;
  const [page, hash] = route.split('#');
  const key = Object.keys(routes).find(key => routes[key] === route)
    || Object.keys(routes).find(key => routes[key] === page);
  if (key && links[key]) {
    const target = new URL(links[key], location.href);
    if (hash && !routes[key].includes('#')) target.hash = hash;
    anchor.setAttribute('href', target.href);
  }
}
for (const element of document.querySelectorAll('[data-site-name]')) element.textContent = site.name;
for (const element of document.querySelectorAll('[data-site-address]')) {
  if (!site.address.trim()) continue;
  element.textContent = site.address;
  element.classList.remove('legal-pending');
}
for (const element of document.querySelectorAll('[data-site-email]')) {
  const anchor = document.createElement('a');
  anchor.href = 'mailto:' + site.email.trim();
  anchor.textContent = site.email.trim();
  element.replaceChildren(anchor);
  element.classList.toggle('legal-pending', /\.(example|invalid|test)$/i.test(site.email.trim()));
}
for (const element of document.querySelectorAll('[data-site-hosting]')) element.textContent = site.hosting.description;
for (const element of document.querySelectorAll('meta[data-site-description]')) {
  element.content = element.dataset.siteDescription.replaceAll('{name}', site.name);
}
const brand = '<a class="brand" href="'+escapeText(links.home)+'"><img alt="" src="'+escapeText(site.logo)+'"><span>'+escapeText(site.name)+'</span></a>';
const link = (key,label) => '<a href="'+escapeText(links[key])+'">'+label+'</a>';
document.title = [document.body.dataset.pageTitle,site.tabTitle].filter(Boolean).join(' | ');
document.querySelector('link[rel="icon"]').href = site.logo;
const serviceItems = [['google','Google Ads','brand-google-ads.svg'],['meta','Meta Ads','brand-meta.svg'],['creative','Creative studio',null]];
const serviceLinks = serviceItems.map(([key,label,icon]) =>
  '<a href="'+escapeText(links[key])+'"><span class="service-menu-icon service-menu-icon--'+key+'" aria-hidden="true">'+(icon ? '<img src="img/'+icon+'" alt="" width="24" height="24" decoding="async">' : materialIcon('auto_awesome'))+'</span><span>'+label+'</span></a>'
).join('');
const serviceMenu = '<div class="service-nav"><div class="service-trigger">'+link('services','Services')+'<button type="button" aria-label="Show service pages" aria-expanded="false" aria-controls="service-options">'+materialIcon('expand_more')+'</button></div><div class="service-options" id="service-options">'+serviceLinks+'</div></div>';
document.querySelector('#header').innerHTML = '<div class="nav-inner">'+brand+'<nav class="nav-links" aria-label="Main navigation">'+link('about','About')+serviceMenu+link('team','Team')+link('reviews','Reviews')+link('pricing','Pricing')+'</nav><a class="btn" href="'+escapeText(links.contact)+'">Let’s talk</a><button type="button" class="menu-toggle" aria-haspopup="dialog" aria-expanded="false" aria-controls="mobile-navigation" aria-label="Open menu">'+materialIcon('menu')+'<span class="menu-toggle-label">Menu</span></button></div>';

const menu = document.querySelector('.menu-toggle');
const siteHeader = document.querySelector('#header');
const headerPlaceholder = document.createElement('div');
headerPlaceholder.className = 'menu-header-placeholder';
headerPlaceholder.setAttribute('aria-hidden', 'true');
const menuLabel = menu.querySelector('.menu-toggle-label');
const menuIcon = menu.querySelector('.material-icon');
const mobileNav = document.createElement('dialog');
mobileNav.id = 'mobile-navigation';
mobileNav.className = 'mobile-navigation';
mobileNav.setAttribute('aria-label', 'Site menu');
const mobileItems = [
  ['about','About','object-hero.webp'],
  ['services','Services','icon-search.webp'],
  ['team','Team','faces-camera.webp'],
  ['reviews','Reviews','icon-social.webp'],
  ['pricing','Pricing','process-timer.webp'],
  ['contact','Contact','faces-mic.webp']
];
const mobileRows = mobileItems.map(([key,label,icon]) => {
  const row = '<a class="menu-row-link" href="'+escapeText(links[key])+'"><img alt="" src="img/'+icon+'" width="44" height="44" decoding="async"><span class="menu-row-label">'+label+'</span></a>';
  if (key === 'services') return '<div class="menu-row menu-services">'+row+'<button type="button" class="menu-expand" aria-controls="mobile-service-options" aria-expanded="false" aria-label="Show service pages">'+materialIcon('add')+'</button><div id="mobile-service-options" hidden><div class="mobile-service-list">'+serviceLinks+'</div></div></div>';
  return '<div class="menu-row">'+row+'</div>';
}).join('');
const mobileLegal = [['privacy','Privacy','Privacy Policy'],['terms','Terms','Terms & Conditions'],['cookies','Cookies','Cookie Policy']].map(([key,label,title]) => '<a href="'+escapeText(links[key])+'" aria-label="'+escapeText(title)+'">'+label+'</a>').join('');
mobileNav.innerHTML = '<div class="menu-panel"><div class="menu-header-slot"></div><div class="menu-surface"><div class="mobile-menu-scroll"><div class="mobile-menu-content"><div class="menu-art" aria-hidden="true"><img src="img/object-ads.webp" alt=""><img src="img/process-pointer.webp" alt=""></div><nav aria-label="Mobile navigation">'+mobileRows+'</nav><span class="menu-colour-rail" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div></div><nav class="menu-legal" aria-label="Legal pages">'+mobileLegal+'</nav></div></div>';
document.body.append(mobileNav);
const mobileBreakpoint = matchMedia('(max-width: 1024px), (max-width: 1366px) and (pointer: coarse)');
const menuMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menuHeaderSlot = mobileNav.querySelector('.menu-header-slot');
const menuSurface = mobileNav.querySelector('.menu-surface');
const expandServices = mobileNav.querySelector('.menu-expand');
const mobileServices = document.querySelector('#mobile-service-options');
const mobileServiceList = mobileServices.firstElementChild;
let servicesExpanded = false;
let servicesAnimation = null;
function showMobileServices(expanded, { immediate = false } = {}) {
  const from = mobileServices.hidden ? 0 : mobileServices.getBoundingClientRect().height;
  mobileServices.style.height = from + 'px';
  servicesAnimation?.cancel();
  servicesAnimation = null;
  servicesExpanded = expanded;
  mobileServices.hidden = false;
  mobileServices.inert = !expanded;
  expandServices.setAttribute('aria-expanded', String(expanded));
  expandServices.setAttribute('aria-label', expanded ? 'Hide service pages' : 'Show service pages');
  const to = expanded ? mobileServiceList.getBoundingClientRect().height : 0;
  const finish = () => {
    mobileServices.hidden = !servicesExpanded;
    mobileServices.style.removeProperty('height');
    servicesAnimation?.cancel();
    servicesAnimation = null;
  };
  if (immediate || menuMotion.matches || !mobileServices.animate || Math.abs(to - from) < .5) {
    finish();
    return;
  }
  const animation = mobileServices.animate([{height:from+'px'}, {height:to+'px'}], {
    duration: 360, easing: 'cubic-bezier(.25,.1,.25,1)', fill: 'both'
  });
  servicesAnimation = animation;
  animation.onfinish = () => {
    if (servicesAnimation === animation) finish();
  };
}
let menuScrollPosition = 0;
let menuPhase = 'closed';
let panelAnimation = null;
let itemAnimations = [];
let menuDestination = null;
let returnMenuFocus = true;

function setMenuButton(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menuLabel.textContent = open ? 'Close' : 'Menu';
  menuIcon.classList.toggle('material-menu', !open);
  menuIcon.classList.toggle('material-close', open);
}

function finishMenuClose() {
  menuPhase = 'closed';
  mobileNav.classList.remove('is-visible');
  if (mobileNav.open) mobileNav.close();
  if (headerPlaceholder.isConnected) headerPlaceholder.replaceWith(siteHeader);
  panelAnimation?.cancel();
  panelAnimation = null;
  itemAnimations.forEach(animation => animation.cancel());
  itemAnimations = [];
  document.documentElement.classList.remove('menu-locked');
  document.body.style.removeProperty('--menu-offset');
  window.scrollTo({top: menuScrollPosition, behavior: 'instant'});
  setMenuButton(false);
  showMobileServices(false, {immediate:true});
  if (returnMenuFocus && mobileBreakpoint.matches) menu.focus({preventScroll:true});
  const destination = menuDestination;
  menuDestination = null;
  if (destination) location.assign(destination);
}

function closeMenu({ immediate = false, returnFocus = true } = {}) {
  if (!mobileNav.open) return;
  returnMenuFocus = returnFocus;
  menu.setAttribute('aria-expanded', 'false');
  mobileNav.classList.remove('is-visible');
  if (immediate || menuMotion.matches || !menuSurface.animate) {
    finishMenuClose();
    return;
  }
  if (menuPhase === 'closing') return;
  menuPhase = 'closing';
  const current = getComputedStyle(menuSurface);
  const from = {opacity:current.opacity, transform:current.transform};
  panelAnimation?.cancel();
  const animation = menuSurface.animate([from, {opacity:0, transform:'translateY(-10px)'}], {
    duration:360, easing:'cubic-bezier(.4,0,.2,1)', fill:'both'
  });
  panelAnimation = animation;
  animation.onfinish = () => {
    if (panelAnimation === animation) finishMenuClose();
  };
}
menu.addEventListener('click', () => {
  if (mobileNav.open) {
    closeMenu();
    return;
  }
  menuPhase = 'opening';
  menuDestination = null;
  menuScrollPosition = window.scrollY;
  headerPlaceholder.style.height = siteHeader.getBoundingClientRect().height + 'px';
  siteHeader.before(headerPlaceholder);
  document.body.style.setProperty('--menu-offset', -menuScrollPosition+'px');
  document.documentElement.classList.add('menu-locked');
  menuHeaderSlot.append(siteHeader);
  mobileNav.showModal();
  mobileNav.querySelector('.mobile-menu-scroll').scrollTop = 0;
  setMenuButton(true);
  menu.focus({preventScroll:true});
  getComputedStyle(mobileNav, '::backdrop').opacity;
  mobileNav.classList.add('is-visible');
  if (menuMotion.matches || !menuSurface.animate) {
    menuPhase = 'open';
    return;
  }
  const animation = menuSurface.animate([
    {opacity:0, transform:'translateY(-12px)'},
    {opacity:1, transform:'translateY(0)'}
  ], {duration:440, easing:'cubic-bezier(.2,.8,.2,1)', fill:'both'});
  panelAnimation = animation;
  animation.onfinish = () => {
    if (panelAnimation !== animation || menuPhase !== 'opening') return;
    menuPhase = 'open';
    panelAnimation = null;
    animation.cancel();
  };
  itemAnimations = [...mobileNav.querySelectorAll('.menu-art, .menu-row, .menu-colour-rail')].map((item, index) =>
    item.animate([{opacity:0, transform:'translateY(12px)'}, {opacity:1, transform:'translateY(0)'}], {
      duration:400, delay:45 + index * 28, easing:'cubic-bezier(.2,.8,.2,1)', fill:'backwards'
    })
  );
});
expandServices.addEventListener('click', () => showMobileServices(!servicesExpanded));
mobileNav.addEventListener('cancel', event => {
  event.preventDefault();
  closeMenu();
});
mobileNav.addEventListener('click', event => {
  const anchor = event.target.closest('a[href]');
  if (!anchor || event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || anchor.target || anchor.hasAttribute('download')) return;
  event.preventDefault();
  if (menuPhase === 'closing') return;
  menuDestination = anchor.href;
  closeMenu({returnFocus:false});
});
mobileNav.addEventListener('close', () => {
  if (menuPhase !== 'closed') finishMenuClose();
});
mobileBreakpoint.addEventListener('change', () => {
  if (!mobileBreakpoint.matches) closeMenu({immediate:true, returnFocus:false});
  setDropdown(false);
});
menuMotion.addEventListener('change', () => {
  if (!menuMotion.matches) return;
  if (menuPhase === 'closing') finishMenuClose();
  else if (mobileNav.open) {
    panelAnimation?.cancel();
    panelAnimation = null;
    itemAnimations.forEach(animation => animation.cancel());
    itemAnimations = [];
    menuPhase = 'open';
  }
  showMobileServices(servicesExpanded, {immediate:true});
});
window.addEventListener('pagehide', () => {
  menuDestination = null;
  closeMenu({immediate:true, returnFocus:false});
});

const serviceNav = document.querySelector('.service-nav');
const toggleServices = serviceNav.querySelector('button');
function setDropdown(open) {
  serviceNav.classList.toggle('expanded',open);
  toggleServices.setAttribute('aria-expanded',String(open));
}
toggleServices.onclick = () => setDropdown(!serviceNav.classList.contains('expanded'));
serviceNav.onpointerenter = e => {if(e.pointerType==='mouse' && !mobileBreakpoint.matches) setDropdown(true)};
serviceNav.onpointerleave = e => {if(e.pointerType==='mouse' && !mobileBreakpoint.matches && !serviceNav.contains(document.activeElement)) setDropdown(false)};
serviceNav.onfocusout = e => {if(!serviceNav.contains(e.relatedTarget)) setDropdown(false)};
document.addEventListener('pointerdown', e => {if(!serviceNav.contains(e.target)) setDropdown(false)});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && serviceNav.classList.contains('expanded')) {
    setDropdown(false);
    toggleServices.focus();
  }
});
const footerLinkGroups = [
  {about:'About',services:'Services',team:'Team',reviews:'Reviews',pricing:'Pricing',contact:'Contact'},
  {privacy:'Privacy Policy',terms:'Terms & Conditions',cookies:'Cookie Policy'}
];
const footerLinks = footerLinkGroups.map(group => '<div class="foot-link-row">'+Object.entries(group).map(([key,label]) => link(key,label)).join('')+'</div>').join('');
document.querySelector('#footer').innerHTML='<div class="foot-inner"><div>'+brand+'<p>'+escapeText(site.footer)+'</p><a href="mailto:'+escapeText(site.email)+'">'+escapeText(site.email)+'</a>'+(site.address?'<p>'+escapeText(site.address)+'</p>':'')+'</div><nav aria-label="Footer" class="foot-links">'+footerLinks+'</nav><div class="foot-note"><p>'+escapeText(site.disclaimer)+'</p><p>© '+escapeText(site.name)+'. Third-party rights remain with their owners.</p></div></div>';
const footer=document.querySelector('.foot-inner');
const signature=document.createElement('a');signature.className='foot-signature';signature.href=links.home;signature.textContent=site.name;
footer.insertBefore(signature,footer.querySelector('.foot-note'));
const sculpture = document.createElement('img');
sculpture.className = 'footer-sculpture';
sculpture.src = 'img/footer-sculpture.webp';
sculpture.alt = '';
sculpture.loading = 'lazy';
sculpture.decoding = 'async';
sculpture.width = 528;
sculpture.height = 528;
footer.append(sculpture);
let policyAccepted=false;
try{policyAccepted=!!localStorage.getItem('loud-policy')}catch{}
if(!policyAccepted){const chip=document.createElement('aside');chip.className='policy-chip';chip.setAttribute('aria-label','Cookie and browser storage notice');chip.innerHTML='<a href="'+escapeText(links.cookies)+'">Notice preference; no tracking</a><button>Got it</button>';chip.querySelector('button').onclick=()=>{try{localStorage.setItem('loud-policy','1')}catch{}chip.remove()};document.body.append(chip)}
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !motion.matches) {
  sculpture.classList.add('footer-sculpture--pending');
  const footerDrop = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .3) continue;
      footerDrop.unobserve(sculpture);
      sculpture.decode().catch(() => {}).then(() => {
        sculpture.classList.remove('footer-sculpture--pending');
        if (!motion.matches) sculpture.classList.add('footer-sculpture--dropping');
      });
    }
  }, {threshold: .3});
  footerDrop.observe(sculpture);
  motion.addEventListener('change', event => {
    if (!event.matches) return;
    footerDrop.disconnect();
    sculpture.classList.remove('footer-sculpture--pending', 'footer-sculpture--dropping');
  });
}
document.addEventListener('click',event=>{const a=event.target.closest('a[href]');if(!a||a.target||event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||motion.matches)return;const url=new URL(a.href);if(url.origin!==location.origin||!['http:','https:','file:'].includes(url.protocol)||url.pathname===location.pathname||document.querySelector('.travel'))return;event.preventDefault();const cover=document.createElement('div');cover.className='travel';cover.innerHTML='<div class="travel-key"><img src="'+escapeText(site.logo)+'" alt=""><span>'+escapeText(site.name)+'</span><div class="load-rail"><i></i><i></i><i></i><i></i></div></div>';document.body.append(cover);setTimeout(()=>location.assign(url.href),440)});
window.addEventListener('pageshow',()=>document.querySelector('.travel')?.remove());
function rotatingDeck(id, render, count) {
  const deck = document.querySelector('[data-deck="' + id + '"]');
  let position = 0;
  const move = step => {
    position = (position + step + count) % count;
    render(deck, position);
  };
  if (id === 'services') {
    let start = null;
    let dragged = false;
    deck.addEventListener('pointerdown', event => {
      start = [event.clientX, event.clientY];
      dragged = false;
    });
    deck.addEventListener('pointerup', event => {
      if (!start) return;
      const dx = event.clientX - start[0];
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.clientY - start[1])) {
        dragged = true;
        move(dx > 0 ? -1 : 1);
      }
      start = null;
    });
    deck.addEventListener('pointercancel', () => { start = null });
    deck.addEventListener('click', event => {
      if (dragged) { event.preventDefault(); dragged = false }
    }, true);
  }
  move(0);
  return move;
}
if(document.querySelector('#concepts')){
const ticker='<div>'+[['Google Ads','ads_click'],['Meta Ads','campaign'],['Performance Creative','auto_awesome'],['YouTube Ads','play_circle'],['Google Shopping','shopping_bag']].map(([label, icon])=>'<span>'+label+'</span>'+materialIcon(icon)).join('')+'</div>';
document.querySelector('.ticker-track').innerHTML=ticker.repeat(4);
const services=[['Google Ads','Reach people searching for exactly what you sell.','google','search','#c2ff49'],['Meta Ads','Give the right audience a reason to pause mid-scroll.','meta','social','#ff81bd'],['Creative studio','Turn one sharp idea into assets made for each placement.','creative','creative','#a5baff']];
rotatingDeck('services',(deck,i)=>{deck.innerHTML=services.map((_,j)=>{const [name,desc,key,icon,color]=services[(i+j)%services.length];return '<a class="service-card service-'+key+'" href="'+escapeText(links[key])+'" style="background:'+color+'">'+brandMarks([key === 'creative' ? 'youtube' : key], 'service-brand')+'<img src="img/icon-'+icon+'.webp" alt=""><h3>'+name+'</h3><p>'+desc+'</p><span class="card-link">Explore service</span></a>'}).join('')},3);
const concepts=[['Product launch','Squeeze play.','A citrus drink launch concept pairing a tight product crop with a single, unmistakable colour. Designed for Instagram feed placements.',10,'#ff81bd'],['Retail creative','Carry colour.','A bold accessory gets a stripped-back product story for a Meta carousel. The bag stays in focus from the first frame to the last.',11,'#b7a0ff'],['Display creative','Think bigger.','A display concept that takes its cue from outdoor posters: a bold silhouette, space around the subject and a single message.',12,'#ffc45a'],['Shopping creative','Up to speed.','An athletic footwear concept exploring how a tactile product detail can carry a Shopping campaign into a social launch.',14,'#c2ff49']];
const deck = document.querySelector('[data-deck="concepts"]');
deck.setAttribute('aria-live', 'off');
let currentConcept = 0;
let conceptVisible = false;
let conceptTimer;
let cycleVersion = 0;
const slides = concepts.map(([tag, title, copy, photo, color], index) => {
  const slide = document.createElement('article');
  slide.className = 'concept-slide';
  slide.style.backgroundColor = color;
  slide.classList.toggle('active', index === 0);
  slide.setAttribute('aria-hidden', String(index !== 0));
  slide.innerHTML = '<figure><img decoding="async" loading="lazy" src="img/p' + photo + '.webp" alt="' + tag + ' campaign study"></figure><div><small>' + tag + ' / Studio concept</small><h3>' + title + '</h3><p>' + copy + '</p></div>';
  deck.append(slide);
  return slide;
});
function startConceptClock() {
  clearTimeout(conceptTimer);
  const version = ++cycleVersion;
  if (!conceptVisible || document.hidden || motion.matches) return;
  const next = (currentConcept + 1) % slides.length;
  const image = slides[next].querySelector('img');
  image.loading = 'eager';
  const ready = image.decode().then(() => true, () => image.complete && image.naturalWidth > 0);
  conceptTimer = setTimeout(async () => {
    const decoded = await ready;
    if (version !== cycleVersion) return;
    if (decoded) {
      slides[currentConcept].classList.remove('active');
      slides[currentConcept].setAttribute('aria-hidden', 'true');
      slides[next].classList.add('active');
      slides[next].setAttribute('aria-hidden', 'false');
      currentConcept = next;
    }
    startConceptClock();
  }, 3000);
}
new IntersectionObserver(([entry]) => {
  conceptVisible = entry.isIntersecting;
  startConceptClock();
}).observe(deck);
motion.addEventListener('change', startConceptClock);
document.addEventListener('visibilitychange', startConceptClock);
document.querySelector('.team-grid').innerHTML=[['Strategy','Audience research and campaign planning.',15,'strategy'],['Paid media','Google and Meta campaign management.',13,'media'],['Art direction','Photography, motion and ad concepts.',9,'studio']].map(([name,desc,img,icon])=>'<article class="team-item"><figure><img loading="lazy" src="img/p'+img+'.webp" alt="'+name+' editorial study"></figure><img loading="lazy" src="img/icon-'+icon+'.webp" alt=""><h3>'+name+'</h3><p>'+desc+'</p></article>').join('');
document.querySelector('.pricing-grid').innerHTML=site.plans.map(plan=>'<article class="plan">'+brandMarks(['google','meta','youtube'], 'plan-brands')+'<h3>'+escapeText(plan.name)+'</h3><div class="price">'+escapeText(plan.price)+' <small>'+escapeText(plan.unit)+'</small></div><p>'+escapeText(plan.summary)+'</p><ul>'+plan.includes.map(item=>'<li>'+escapeText(item)+'</li>').join('')+'</ul><a href="'+escapeText(links.contact)+'" class="btn">Discuss '+escapeText(plan.name)+'</a></article>').join('');
const bands=[['Audience insight','Search intent','search'],['Google Ads','Meta Ads','ads_click'],['Art direction','Motion design','auto_awesome']];
document.querySelectorAll('.team-item').forEach((card,i)=>{card.tabIndex=0;const band=document.createElement('div');band.className='team-band';band.setAttribute('aria-hidden','true');for(let j=0;j<2;j++){const words=document.createElement('b');words.innerHTML=(escapeText(bands[i][0])+' '+materialIcon(bands[i][2])+' '+escapeText(bands[i][1])+'  /  ').repeat(3);band.append(words)}card.querySelector('figure').append(band)});
if(site.reviews.length){const area=document.querySelector('#reviews-content');area.replaceChildren(...site.reviews.map(review=>{const q=document.createElement('blockquote');q.textContent='“'+review.quote+'” — '+review.author;return q}))}
const about=document.querySelector('.about');let queued=false;window.addEventListener('scroll',()=>{if(queued||motion.matches)return;queued=true;requestAnimationFrame(()=>{about.style.setProperty('--delta',Math.min(22,Math.max(-22,about.getBoundingClientRect().top*.05))+'px');queued=false})},{passive:true});
}
if('IntersectionObserver' in window){const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('revealed');reveal.unobserve(entry.target)}}),{threshold:.05});document.querySelectorAll('main section').forEach(section=>reveal.observe(section))}

const tagStacks = document.querySelectorAll('.tag-stack');
if (tagStacks.length && 'IntersectionObserver' in window && !motion.matches) {
  const assembleTags = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('tag-stack--pending');
      target.classList.add('tag-stack--assembled');
      assembleTags.unobserve(target);
    }
  }, {threshold: .2, rootMargin: '0px 0px -24px 0px'});
  for (const stack of tagStacks) {
    stack.querySelectorAll('a').forEach((tag, index) => {
      tag.style.setProperty('--tag-index', index);
    });
    stack.classList.add('tag-stack--pending');
    assembleTags.observe(stack);
    stack.addEventListener('focusin', () => {
      stack.classList.remove('tag-stack--pending', 'tag-stack--assembled');
      assembleTags.unobserve(stack);
    });
  }
  motion.addEventListener('change', event => {
    if (!event.matches) return;
    assembleTags.disconnect();
    tagStacks.forEach(stack => stack.classList.remove('tag-stack--pending', 'tag-stack--assembled'));
  });
}

function prepareHeading(heading) {
  if (heading.dataset.typed || !heading.textContent.trim()) return;
  heading.dataset.typed = 'true';
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  heading.setAttribute('aria-label', heading.innerText.trim().replace(/\s+/g, ' '));
  let index = 0;
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const part of node.data.split(/(\s+)/)) {
      if (!part.trim()) {fragment.append(part); continue}
      const word = document.createElement('span');
      word.className = 'type-word';
      word.setAttribute('aria-hidden','true');
      for (const letter of part) {
        const glyph = document.createElement('span');
        glyph.className = 'type-glyph';
        glyph.textContent = letter;
        glyph.style.setProperty('--delay', (index++ * 27) + 'ms');
        word.append(glyph);
      }
      fragment.append(word);
    }
    node.replaceWith(fragment);
  }
  headingWatch.observe(heading);
}
const headingWatch = new IntersectionObserver(entries => {
  entries.forEach(({target,isIntersecting}) => {
    if (isIntersecting) {target.classList.add('typing'); headingWatch.unobserve(target)}
  });
});
function findHeadings(node) {
  if (node.nodeType !== 1) return;
  if (node.matches('h1,h2,h3,h4')) prepareHeading(node);
  node.querySelectorAll('h1,h2,h3,h4').forEach(prepareHeading);
}
window.addEventListener('DOMContentLoaded', () => {
  findHeadings(document.querySelector('main'));
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(findHeadings)))
    .observe(document.querySelector('main'), {childList:true,subtree:true});
});
