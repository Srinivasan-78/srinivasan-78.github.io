/* Runs before first paint (it is the first child of <body>; App Router does
   not reliably execute a raw inline script in <head>). It decides, from
   flags only, everything the first frame depends on, and writes classes on
   <html> (PROMPT.md §6 "No flash on load", §12, §16b):

   js            scripting is live (the loader only shows with this)
   is-loading    the start lights run; the page behind is inert
   path-2d|3d    phones (≤ 767 px wide or ≤ 500 px tall), lite mode and
                 browsers without WebGL2 get the 2D path; no WebGL context
                 is ever created on it
   lite          lite mode chosen this session (sessionStorage s78-lite)
   rm            prefers-reduced-motion
   muted         the visitor muted sounds (localStorage s78-mute)
   repeat        a prior visit this session (sessionStorage s78-visit)
   data-fx       "reduced" 3D on ≤ 4 cores with a < 768 px screen

   It also carries the failsafe for a connection so slow that the app's own
   scripts have not arrived after 10 s (§9 red flag, §7 "never an endless
   spinner"). Until React is running nothing else can act, so this shows the
   server-rendered red flag itself: "Enter lite mode" drops the loader and
   leaves the server-rendered page, which is complete without scripts;
   "Keep waiting" keeps the lights. Once the loader's controller mounts it
   sets window.__s78live and this stands down.

   A URL with a #fragment (e.g. the old /contact → /#contact) would make
   the browser jump to it while the page is still building, and the
   sections above it then grow under the visitor: a 0.99 layout shift. So
   the fragment is set aside here (window.__s78hash) and the shell scrolls
   to it at lights out, once the page behind the gantry is laid out.

   Storage keys are the §2 rule 3 list only. */
const BOOT = `(function(){var d=document.documentElement,c=d.classList,w=window,n=navigator,m=function(q){return w.matchMedia(q).matches},s,l;c.add('js','is-loading');if(location.hash){w.__s78hash=location.hash;try{history.scrollRestoration='manual'}catch(e){}history.replaceState(history.state,'',location.pathname+location.search)}try{s=sessionStorage;l=localStorage}catch(e){}var lite=s&&s.getItem('s78-lite')==='1';if(lite)c.add('lite');if(m('(prefers-reduced-motion: reduce)'))c.add('rm');if(l&&l.getItem('s78-mute')==='1')c.add('muted');if(s){if(s.getItem('s78-visit'))c.add('repeat');s.setItem('s78-visit','1')}c.add(lite||!w.WebGL2RenderingContext||m('(max-width: 767px), (max-height: 500px)')?'path-2d':'path-3d');d.setAttribute('data-fx',n.hardwareConcurrency<=4&&Math.min(screen.width,screen.height)<768?'reduced':'full');if('serviceWorker'in n&&location.hostname!=='localhost')w.addEventListener('load',function(){(w.requestIdleCallback||setTimeout)(function(){n.serviceWorker.register('/sw.js').catch(function(){})})});setTimeout(function(){if(w.__s78live)return;var f=d.querySelector('#redflag');if(!f||(s&&s.getItem('s78-lite')!=null)){c.remove('is-loading');return}f.hidden=false;var k=f.querySelector('[data-redflag=wait]');k&&k.focus();f.onclick=function(e){var b=e.target.closest&&e.target.closest('[data-redflag]');if(!b||w.__s78live)return;var x=b.getAttribute('data-redflag')==='lite';s&&s.setItem('s78-lite',x?'1':'0');f.hidden=true;if(x){c.add('lite','path-2d');c.remove('is-loading','path-3d')}}},10000)})();`;

export default function BootScript() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
