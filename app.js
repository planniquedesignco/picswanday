"use strict";
document.documentElement.classList.add("js");
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
const icon=(id,cls="")=>'<svg aria-hidden="true" class="'+cls+'"><use href="#'+id+'"/></svg>';
const nav=$("#nav"), header=$("#header"), toggle=$(".menu-toggle"), heroVideo=$("#heroVideo");
function closeMenu(){header.classList.remove("menu-open");toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Open menu")}
toggle.addEventListener("click",()=>{if(header.classList.contains("menu-open"))closeMenu();else{header.classList.add("menu-open");toggle.setAttribute("aria-expanded","true");toggle.setAttribute("aria-label","Close menu")}});
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));window.addEventListener("resize",()=>{if(innerWidth>850)closeMenu()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu()});
// Background playback is automatic; respect the device's reduced-motion preference.
if(reduced.matches){heroVideo.autoplay=false;heroVideo.pause();}else{heroVideo.play().catch(()=>{});}
reduced.addEventListener("change",e=>{if(e.matches){heroVideo.autoplay=false;heroVideo.pause();}else{heroVideo.autoplay=true;heroVideo.play().catch(()=>{});}});
// Scroll choreography: one frame queue, layout-stable measurements, and layered
// motion. The animation progress comes from scroll position, not a timer.
let scheduled=false, motionActive=false, motionCards=[], motionWords=[], motionBlocks=[], motionImages=[];
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const smooth=v=>v*v*(3-2*v);
const motionRoot=document.documentElement;
const finePointer=window.matchMedia("(hover: hover) and (pointer: fine)");
const motionBound=new WeakSet();
const motionCardSelector=".service-card,.team-card,.category-card,.package,.specialty-card,.editorial-shot,.stats > div";
const motionBlockSelector=".about-copy > p,.about-copy > .text-link,.section-head > p,.section-head .kicker,.team-heading > p,.team-heading .kicker,.film-inner > p,.film-inner > a,.contact-copy > p,.contact-details,.filter-row,.extra-services,.custom-package,.gallery-more,.filmstrip,.feedback-carousel,.contact-form,.studio-location";
const motionImageSelector=".team-photo,.category-image,.editorial-image,.service-card";
// Unlike a transformed bounding box, offset geometry never feeds back into itself.
function layoutPageTop(el){let n=el,y=0;while(n){y+=n.offsetTop||0;n=n.offsetParent;}return y}
function collectMotion(){
 if(!motionActive)return;
 motionCards=$$(motionCardSelector).map(el=>{
  el.classList.add("motion-card");
  if(!motionBound.has(el)){
   motionBound.add(el);
   el.addEventListener("pointermove",e=>{
    if(reduced.matches||!finePointer.matches||e.pointerType!=="mouse")return;
    const r=el.getBoundingClientRect(),x=clamp((e.clientX-r.left)/Math.max(r.width,1)),y=clamp((e.clientY-r.top)/Math.max(r.height,1));
    el.style.setProperty("--pointer-x",x*100+"%");el.style.setProperty("--pointer-y",y*100+"%");
    el.style.setProperty("--hover-rx",((.5-y)*5).toFixed(2)+"deg");el.style.setProperty("--hover-ry",((x-.5)*6).toFixed(2)+"deg");
   },{passive:true});
   el.addEventListener("pointerleave",()=>{el.style.setProperty("--hover-rx","0deg");el.style.setProperty("--hover-ry","0deg")},{passive:true});
  }
  return {el,order:Array.prototype.indexOf.call(el.parentElement.children,el)};
 });
 motionBlocks=$$(motionBlockSelector);
 motionBlocks.forEach(el=>el.classList.add("motion-block"));
 motionImages=$$(motionImageSelector).map((el,i)=>{el.classList.add("motion-image");return{el,sign:i%2===0?1:-1}});
 onScroll();
}
function splitHeading(el){
 if(el.classList.contains("motion-heading"))return;
 const words=[];const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 const spoken=el.innerText.replace(/\s+/g," ").trim();
 nodes.forEach(node=>{
  const f=document.createDocumentFragment();
  node.textContent.split(/(\s+)/).forEach(part=>{
   if(!part)return;
   if(/^\s+$/.test(part)){f.append(document.createTextNode(part));return}
   const outer=document.createElement("span"),inner=document.createElement("span");
   outer.className="motion-word";inner.className="motion-word-inner";outer.setAttribute("aria-hidden","true");inner.textContent=part;outer.append(inner);f.append(outer);words.push(outer);
  });node.replaceWith(f);
 });
 words.forEach((word,i)=>word.style.setProperty("--word-offset",(i/Math.max(words.length-1,1)*.37).toFixed(3)));
 el.setAttribute("aria-label",spoken);el.classList.add("motion-heading");motionWords.push(el);
}
function initMotion(){
 if(motionActive)return;
 motionActive=true;
 $$("main h2").forEach(splitHeading);
 collectMotion();
 // Dynamic portfolio/category tabs replace cards, so re-register only those lists.
 const changed=new MutationObserver(()=>collectMotion());
 ["#gallery","#packageGrid"].forEach(sel=>{const el=$(sel);if(el)changed.observe(el,{childList:true})});
 motionRoot.classList.add("motion-ready");
 updateScrollMotion();
}
function updateScrollMotion(){
 const y=window.scrollY,h=Math.max(innerHeight,1),w=innerWidth,small=w<=700,root=document.documentElement;
 const max=root.scrollHeight-h;
 const progress=max>0?clamp(y/max):0;
 const motionOK=motionActive&&!reduced.matches;
 // Read all geometries before applying styles. Only elements near the viewport
 // receive animation values; everything above it remains perfectly settled.
 const entries=[];
 if(motionOK){
  for(const el of motionWords){const top=layoutPageTop(el)-y;entries.push({el,kind:"heading",p:clamp((h*.98-top)/(h*(small?.31:.36)))})}
  for(const {el,order} of motionCards){
   const top=layoutPageTop(el)-y;
   const stagger=(order%(small?2:3))*(small?.027:.04)*h;
   const p=smooth(clamp((h*1.035-top-stagger)/(h*(small?.32:.42))));
   entries.push({el,kind:"card",p,sign:order%2===0?-1:1});
  }
  for(const el of motionBlocks){const top=layoutPageTop(el)-y;entries.push({el,kind:"block",p:smooth(clamp((h*1.04-top)/(h*.35)))})}
  for(const {el,sign} of motionImages){
   const top=layoutPageTop(el)-y,height=el.offsetHeight;
   if(top<h+150&&top+height>-150){
    const pos=clamp((h/2-(top+height/2))/(h*.68),-1,1);
    const travel=Math.min(small?20:42,height*(small?.075:.09));
    entries.push({el,kind:"image",offset:pos*travel*sign});
   }
  }
 }
 $(".scroll-progress span").style.width=(progress*100)+"%";header.classList.toggle("scrolled",y>30);
 if(motionOK){
  const hero=$(".hero"),heroHeight=hero.offsetHeight;
  if(y<heroHeight+60){
   const hy=Math.min(y*(small?.19:.30),heroHeight*.15);
   $(".hero-media").style.setProperty("--hero-y",hy.toFixed(1)+"px");
   const copy=$(".hero-content");copy.style.setProperty("--hero-copy-y",(-Math.min(y*(small?.09:.15),heroHeight*.11)).toFixed(1)+"px");
  }
  const film=$(".film-image"),filmWrap=$(".film-break");
  const fr=filmWrap.getBoundingClientRect();
  if(fr.top<h+150&&fr.bottom>-150){const amount=clamp((h/2-(fr.top+fr.height/2))*.19,-Math.min(75,fr.height*.105),Math.min(75,fr.height*.105));film.style.setProperty("--parallax",amount.toFixed(1)+"px")}
  for(const item of entries){
   if(item.kind==="image"){item.el.style.setProperty("--image-y",item.offset.toFixed(1)+"px");continue}
   const value=item.p.toFixed(3);if(item.el.dataset.motionProgress===value)continue;
   item.el.dataset.motionProgress=value;
   item.el.style.setProperty(item.kind==="heading"?"--heading-progress":"--enter",value);
   if(item.kind==="card")item.el.style.setProperty("--enter-direction",item.sign);
  }
 }
}
function onScroll(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;updateScrollMotion()})}
window.addEventListener("scroll",onScroll,{passive:true});
window.addEventListener("resize",onScroll,{passive:true});
window.addEventListener("pageshow",onScroll);
reduced.addEventListener("change",()=>{if(!reduced.matches)collectMotion();onScroll()});
onScroll();
const counters=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){const el=entry.target;const count=Number(el.dataset.count);const suffix=el.dataset.suffix||"";if(!reduced.matches){let start=performance.now();const step=now=>{let p=Math.min((now-start)/1250,1);el.textContent=Math.round(count*(1-Math.pow(1-p,3)))+suffix;if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)}counters.unobserve(el)}})},{threshold:.3});$$("[data-count]").forEach(x=>counters.observe(x));
const sections=$$("main section[id]");const sectionObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)$$("nav a").forEach(a=>a.classList.toggle("active",a.hash==="#"+entry.target.id))})},{rootMargin:"-26% 0px -50% 0px"});sections.forEach(s=>sectionObserver.observe(s));
let galleryFilter="All",lightboxItems=[],lightboxIndex=0,lastFocus=null,collectionFocus=null;
const gallery=$("#gallery"),lightbox=$("#lightbox"),collectionDialog=$("#collectionDialog");
const galleryFilters=$("#galleryFilters");
function safeText(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderGallery(){
 const list=galleryFilter==="All"?collections:collections.filter(x=>x.group===galleryFilter);
 gallery.innerHTML=list.map((c,i)=>'<button type="button" class="gallery-item category-card" style="animation-delay:'+Math.min(i*.035,.3)+'s" data-key="'+c.key+'" aria-label="Browse '+safeText(c.title)+'"><span class="category-image depth-photo"><img src="assets/'+c.cover+'.webp" alt="'+safeText(c.title)+'" loading="lazy" decoding="async"></span><span class="category-meta"><span><strong>'+safeText(c.title)+'</strong><small>'+c.photos.length+' photos</small></span><span class="icon-button">'+icon("chev")+'</span></span></button>').join("");
 gallery.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>openCollection(collections.find(c=>c.key===b.dataset.key),b)));
 onScroll();
}
galleryFilters.addEventListener("click",e=>{let b=e.target.closest("button");if(!b)return;galleryFilter=b.dataset.filter;galleryFilters.querySelectorAll("button").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b))});renderGallery()});
renderGallery();
function prepareCollection(title,subtitle,focus){collectionFocus=focus;$("#collectionTitle").textContent=title;$("#collectionCount").textContent=subtitle;document.body.classList.add("modal-open");collectionDialog.showModal();collectionDialog.scrollTop=0;$(".collection-close").focus()}
function openCollection(c,focus){
 const container=$("#collectionPhotos");container.className="collection-photos";
 container.innerHTML=c.photos.map((p,i)=>'<button class="collection-photo" type="button" data-photo="'+i+'" aria-label="View photo '+(i+1)+'"><img src="assets/'+p[0]+'.webp" alt="'+safeText(p[3])+'" loading="lazy" decoding="async"><span class="icon-button">'+icon("plus")+'</span></button>').join("");
 container.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>openLightbox(c.photos,Number(b.dataset.photo),b)));
 prepareCollection(c.title,c.photos.length+" photographs",focus);
}
$("#albumGallery").addEventListener("click",e=>{
 const container=$("#collectionPhotos");container.className="collection-photos album-photos";
 container.innerHTML=publicAlbums.map(a=>'<article class="album-card"><a href="'+safeText(a.url)+'" target="_blank" rel="noopener noreferrer"><div><img src="assets/'+a.image+'.webp" alt="'+safeText(a.title)+'" loading="lazy"></div><span><strong>'+safeText(a.title)+'</strong><small>Open client album</small></span>'+icon("chev")+'</a></article>').join("");
 prepareCollection("Client albums","Published collection covers. Full albums open in Picswanday’s original client galleries.",e.currentTarget);
});
$(".collection-close").addEventListener("click",()=>collectionDialog.close());
collectionDialog.addEventListener("click",e=>{if(e.target===collectionDialog)collectionDialog.close()});
collectionDialog.addEventListener("close",()=>{document.body.classList.toggle("modal-open",lightbox.open);collectionFocus?.focus()});
function openLightbox(items,i,focus){lightboxItems=items;lightboxIndex=i;lastFocus=focus;showLightbox();document.body.classList.add("modal-open");lightbox.showModal();$(".lightbox-close").focus()}
function showLightbox(){const p=lightboxItems[lightboxIndex];$("#lightboxImage").src="assets/"+p[0]+".webp";$("#lightboxImage").alt=p[3];$("#lightboxCaption").textContent=p[1]+" · "+(lightboxIndex+1)+" of "+lightboxItems.length;$(".lightbox-prev").hidden=lightboxItems.length<2;$(".lightbox-next").hidden=lightboxItems.length<2}
function moveLightbox(step){lightboxIndex=(lightboxIndex+step+lightboxItems.length)%lightboxItems.length;showLightbox()}
$(".lightbox-close").addEventListener("click",()=>lightbox.close());$(".lightbox-prev").addEventListener("click",()=>moveLightbox(-1));$(".lightbox-next").addEventListener("click",()=>moveLightbox(1));lightbox.addEventListener("click",e=>{if(e.target===lightbox)lightbox.close()});lightbox.addEventListener("close",()=>{document.body.classList.toggle("modal-open",collectionDialog.open);lastFocus?.focus()});document.addEventListener("keydown",e=>{if(!lightbox.open)return;if(e.key==="ArrowLeft")moveLightbox(-1);if(e.key==="ArrowRight")moveLightbox(1)});
let touchStart=0;lightbox.addEventListener("touchstart",e=>touchStart=e.changedTouches[0].clientX,{passive:true});lightbox.addEventListener("touchend",e=>{let x=e.changedTouches[0].clientX-touchStart;if(Math.abs(x)>60)moveLightbox(x<0?1:-1)},{passive:true});
const filmstrip=document.createElement("div");filmstrip.className="filmstrip";filmstrip.setAttribute("aria-label","More portfolio highlights");
let reel=[["review-alex","Church ceremony","Love","Bride and groom in a church"],["event-audience","Conference moments","Events","Audience during conference"],["review-faizal","Wedding stories","Love","Wedding couple in formal attire"],["event-speaker","Corporate events","Events","Speaker at an awards ceremony"],["prewedding","Pre-wedding","Love","Couple reaching for hands outdoors"],["birthday","Milestone celebrations","Events","Birthday celebration details"]];filmstrip.innerHTML='<div class="filmstrip-track">'+[...reel,...reel].map((p,i)=>'<button type="button" data-reel="'+(i%reel.length)+'" '+(i>=reel.length?'tabindex="-1" aria-hidden="true"':'')+' aria-label="View '+p[1]+'"><img src="assets/'+p[0]+'.webp" alt="'+p[3]+'" loading="lazy"><span>'+p[1]+'</span></button>').join("")+'</div>';$(".gallery-more").after(filmstrip);filmstrip.addEventListener("click",e=>{const b=e.target.closest("button");if(b)openLightbox(reel,Number(b.dataset.reel),b)});filmstrip.addEventListener("touchstart",()=>filmstrip.classList.add("touch-paused"),{passive:true});filmstrip.addEventListener("touchend",()=>setTimeout(()=>filmstrip.classList.remove("touch-paused"),3500),{passive:true});
const packages={
"Wedding":[
{n:"Essential Wedding",k:"Photography",price:"1,800",detail:"5 hours of coverage",items:["Unlimited edited photos within coverage","3-month online gallery","Delivery: 1–3 months"]},
{n:"Essential Wedding",k:"Videography",price:"1,800",detail:"5 hours of coverage",items:["1–3 minute highlight film","3-month online gallery","Delivery: 1–3 months"]},
{n:"Premium Wedding",k:"Photography",price:"3,200",detail:"10 hours of coverage",items:["May be split across two event days","Unlimited edited photos within coverage","6-month online gallery","12R framed print (diamond or matte)","64GB crystal USB and 4R prints","Delivery: 1–3 months"]},
{n:"Premium Wedding",k:"Videography",price:"3,200",detail:"10 hours of coverage",items:["May be split across two event days","4–6 minute highlight film","Drone aerial footage","6-month online gallery","Exclusive 64GB crystal USB 3.0","Delivery: 1–3 months"]},
{n:"Gold Wedding",k:"Photography + videography",price:"4,800",detail:"6 hours of coverage",items:["Unlimited edited photos within coverage","16R canvas print","5–7 minute highlight film","Drone aerial footage","10 × 15 photobook","Exclusive 64GB crystal USB 3.0","6-month sharing and download gallery","Delivery: 1–3 months"],featured:true},
{n:"Platinum Wedding",k:"Photography + videography",price:"8,800",detail:"12 hours of coverage",items:["May be split across two event days","Unlimited edited photos within coverage","Two 5–7 minute highlight films","Drone aerial footage","Same-day video edit","Instant Photo QR for 2 hours","12 × 18 photobook","16R and 12R canvases","Exclusive 64GB crystal USB 3.0","12-month sharing and download gallery","Delivery: 1–3 months"]}
],
"Couples":[
{n:"Engagement / ROM",k:"Photography",price:"700",detail:"4 hours of coverage",service:"Engagement / ROM",items:["500+ edited photos","1-month online gallery","Delivery: 7–14 days"]},
{n:"Pre-Wedding",k:"Photography + videography",price:"1,200",detail:"3 hours of coverage",service:"Pre-wedding",items:["500+ edited photos","1–3 minute highlight film","3-month online gallery","Delivery: 1–3 months"]}
],
"Portraits":[
{n:"Convocation Outdoor",k:"Photography",price:"400",detail:"45-minute session",items:["150–200 edited photos","One preferred location","Strictly 1–9 people","1-month online gallery","Delivery: 3–7 days"]},
{n:"Convocation Studio",k:"Photography",price:"200",detail:"20-minute session",items:["Unlimited shots during coverage","40–60 edited photos","One graduate, one backdrop","Strictly 1–3 adults aged 13+; children free","1-month online gallery","Delivery: 3–7 days"],featured:true},
{n:"Birthday / Anniversary",k:"Photography",price:"500",fixed:true,detail:"3 hours of coverage",service:"Birthday / anniversary",items:["300+ edited photos","1-month online gallery","Indoor or outdoor (restaurant, home or garden)","Delivery: 7–14 days"]},
{n:"Portraiture Studio",k:"Photography",price:"150",detail:"20-minute session",items:["20 edited photos","One backdrop","Strictly 1–2 adults aged 13+; children free","1-month online gallery","Delivery: 3–7 days"]}
]};
let activeTab="Wedding";
function renderPackages(){const list=packages[activeTab];$("#packageGrid").dataset.category=activeTab;$("#packageGrid").innerHTML=list.map((p,i)=>'<article class="package '+(p.featured?"featured":"")+'" style="animation-delay:'+i*.04+'s"><p class="package-kind">'+p.k+'</p><h3>'+p.n+'</h3><div class="price"><span>'+(p.fixed?"Package price":"From")+'</span> RM '+p.price+'</div><p>'+p.detail+'</p><ul>'+p.items.map(x=>'<li>'+icon("check")+x+'</li>').join("")+'</ul><button type="button" class="btn '+(p.featured?"gold-btn":"outline-btn")+'" data-package="'+i+'">Enquire about package</button></article>').join("");$("#priceNote").textContent="Published Picswanday package rates and inclusions. Confirm availability, final pricing and terms directly with the team.";$("#packageGrid").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{let p=list[Number(b.dataset.package)];enquire(p.service||(activeTab==="Wedding"?"Wedding photography & videography":"Portrait / convocation photography"),p.n+" ("+p.k+")")}))}
$("#packageTabs").addEventListener("click",e=>{let b=e.target.closest("button");if(!b)return;activeTab=b.dataset.tab;$("#packageTabs").querySelectorAll("button").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b))});renderPackages()});renderPackages();
function enquire(service,packageName){$("#serviceSelect").value=service;if(packageName){$("#message").value="I'm interested in the "+packageName+" package. ";}$("#contact").scrollIntoView({behavior:reduced.matches?"auto":"smooth"});setTimeout(()=>$("#enquiryForm input[name=name]").focus({preventScroll:true}),reduced.matches?0:500)}
$$(".service-card").forEach(card=>{card.addEventListener("click",()=>enquire(card.dataset.service))});
$$("[data-specialty]").forEach(button=>button.addEventListener("click",()=>enquire(button.dataset.specialty)));
// Editorial photo pair uses the existing accessible full-image viewer.
const editorialPhotos=[
 ["review-alex","Alexander & Jennica","Love","Alexander and Jennica during their church wedding"],
 ["review-faisal","Faisal & Dayang","Love","Faisal and Dayang's wedding portrait"]
];
$$("[data-about-index]").forEach(button=>button.addEventListener("click",()=>openLightbox(editorialPhotos,Number(button.dataset.aboutIndex),button)));

// All six named client testimonials from the original feedback page,
// rendered once, using faithful summaries instead of fabricated quotations.
const reviews=[
 {q:"Delighted by how beautiful all their wedding photographs turned out when they first opened them.",n:"Faisal & Dayang",t:"Wedding",img:"review-faisal",alt:"Faisal and Dayang wedding portrait"},
 {q:"Loved their wedding photographs and expressed heartfelt thanks to the team.",n:"Alexander & Jennica",t:"Wedding",img:"review-alex",alt:"Alexander and Jennica church wedding"},
 {q:"Thankful for their graduation photos and especially appreciative of the team's helpful guidance throughout the session.",n:"Melissa & Friends",t:"Outdoor convocation",img:"review-melissa",alt:"Melissa and friends in graduation attire"},
 {q:"Grateful for the beautiful music video and for helping turn their creative dream into reality.",n:"Abin & Mikhael",t:"Music video",img:"review-abin",alt:"Abin and Mikhael music video session"},
 {q:"Very happy with the team's service on their special day and looking forward to working together again.",n:"Najla & Ilyas",t:"Engagement",img:"review-najla",alt:"Najla and Ilyas engagement portrait"},
 {q:"Loved the photos and film after reviewing everything. The results matched their requests, including the music in the video.",n:"Faizal & Alia",t:"Wedding",img:"review-faizal",alt:"Faizal and Alia wedding portrait"}
];
const reviewCarousel=$("#reviewCarousel"),reviewTrack=$("#reviewTrack"),reviewDots=$("#reviewDots");
reviewTrack.innerHTML=reviews.map((r,i)=>'<article class="client-review" aria-label="'+r.n+' testimonial"><div class="client-review-photo"><img src="assets/'+r.img+'.webp" alt="'+r.alt+'" loading="eager" fetchpriority="low" decoding="async"></div><div class="client-review-content"><p class="client-review-text">'+r.q+'</p><div class="client-review-person"><h3>'+r.n+'</h3><p>'+r.t+'</p></div></div></article>').join("");
let reviewPage=0, reviewTimer,reviewInView=false,reviewHovered=false,reviewFocused=false,reviewPointer=false,reviewScrollTimer,reviewCount=0;
function cardsPerReviewPage(){return window.matchMedia("(max-width: 700px)").matches?1:window.matchMedia("(max-width: 1100px)").matches?2:3;}
function pageCount(){return Math.ceil(reviews.length/cardsPerReviewPage());}
function targetForReview(page){let card=reviewTrack.children[page*cardsPerReviewPage()];return card?Math.min(reviewTrack.scrollWidth-reviewTrack.clientWidth,card.offsetLeft-reviewTrack.children[0].offsetLeft):0;}
function renderReviewDots(){
 const count=pageCount();
 if(count!==reviewCount){reviewDots.innerHTML=Array.from({length:count},(_,i)=>'<button type="button" class="dot" data-review-page="'+i+'" aria-label="Show feedback page '+(i+1)+' of '+count+'" aria-pressed="false"></button>').join("");reviewCount=count;}
 reviewDots.querySelectorAll("button").forEach((b,i)=>{b.classList.toggle("active",i===reviewPage);b.setAttribute("aria-pressed",String(i===reviewPage));});
}
function setReviewPage(page,instant=false){reviewPage=(page+pageCount())%pageCount();reviewTrack.scrollTo({left:targetForReview(reviewPage),behavior:instant||reduced.matches?"auto":"smooth"});renderReviewDots();}
function refreshReviewTimer(){clearInterval(reviewTimer);if(!reduced.matches&&reviewInView&&!reviewHovered&&!reviewFocused&&!reviewPointer&&!document.hidden)reviewTimer=setInterval(()=>setReviewPage(reviewPage+1),5600);}
function shiftReview(step){setReviewPage(reviewPage+step);refreshReviewTimer();}
$(".review-next").addEventListener("click",()=>shiftReview(1));$(".review-prev").addEventListener("click",()=>shiftReview(-1));
reviewDots.addEventListener("click",e=>{const b=e.target.closest("button");if(b){setReviewPage(Number(b.dataset.reviewPage));refreshReviewTimer();}});
reviewTrack.addEventListener("scroll",()=>{clearTimeout(reviewScrollTimer);reviewScrollTimer=setTimeout(()=>{let nearest=0,best=Infinity;for(let i=0;i<pageCount();i++){let d=Math.abs(reviewTrack.scrollLeft-targetForReview(i));if(d<best){nearest=i;best=d;}}reviewPage=nearest;renderReviewDots();},180);},{passive:true});
reviewTrack.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();shiftReview(e.key==="ArrowLeft"?-1:1);}});
reviewCarousel.addEventListener("mouseenter",()=>{reviewHovered=true;refreshReviewTimer();});reviewCarousel.addEventListener("mouseleave",()=>{reviewHovered=false;refreshReviewTimer();});
reviewCarousel.addEventListener("focusin",()=>{reviewFocused=true;refreshReviewTimer();});reviewCarousel.addEventListener("focusout",e=>{if(!reviewCarousel.contains(e.relatedTarget)){reviewFocused=false;refreshReviewTimer();}});
reviewTrack.addEventListener("pointerdown",()=>{reviewPointer=true;refreshReviewTimer();});window.addEventListener("pointerup",()=>{if(reviewPointer){reviewPointer=false;refreshReviewTimer();}});window.addEventListener("pointercancel",()=>{reviewPointer=false;refreshReviewTimer();});
document.addEventListener("visibilitychange",refreshReviewTimer);reduced.addEventListener("change",refreshReviewTimer);
new IntersectionObserver(entries=>{reviewInView=entries[0].isIntersecting;refreshReviewTimer();},{threshold:.12}).observe(reviewCarousel);
new ResizeObserver(()=>{reviewPage=Math.min(reviewPage,pageCount()-1);setReviewPage(reviewPage,true);refreshReviewTimer();}).observe(reviewTrack);
renderReviewDots();
$("#enquiryForm").addEventListener("submit",e=>{e.preventDefault();let fd=new FormData(e.currentTarget);const text=["Hi Picswanday! I'd like to enquire about a session.","","Name: "+fd.get("name"),"Phone: "+fd.get("phone"),"Service: "+fd.get("service"),fd.get("date")?"Date: "+fd.get("date"):"",fd.get("venue")?"Venue: "+fd.get("venue"):"",fd.get("message")?"Details: "+fd.get("message"):""].filter(Boolean).join("\n");window.open("https://wa.me/60128073500?text="+encodeURIComponent(text),"_blank","noopener,noreferrer")});
$("#year").textContent=new Date().getFullYear();

// All dynamic content has now been rendered.
initMotion();
if(document.fonts && document.fonts.ready)document.fonts.ready.then(onScroll);
