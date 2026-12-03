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

   Storage keys are the §2 rule 3 list only. Kept under 1 KB. */
const BOOT = `(function(){var d=document.documentElement,c=d.classList,w=window,n=navigator,m=function(q){return w.matchMedia(q).matches},s,l;c.add('js','is-loading');try{s=sessionStorage;l=localStorage}catch(e){}var lite=s&&s.getItem('s78-lite')==='1';if(lite)c.add('lite');if(m('(prefers-reduced-motion: reduce)'))c.add('rm');if(l&&l.getItem('s78-mute')==='1')c.add('muted');if(s){if(s.getItem('s78-visit'))c.add('repeat');s.setItem('s78-visit','1')}c.add(lite||!w.WebGL2RenderingContext||m('(max-width: 767px), (max-height: 500px)')?'path-2d':'path-3d');d.setAttribute('data-fx',n.hardwareConcurrency<=4&&Math.min(screen.width,screen.height)<768?'reduced':'full');if('serviceWorker'in n&&location.hostname!=='localhost')w.addEventListener('load',function(){(w.requestIdleCallback||setTimeout)(function(){n.serviceWorker.register('/sw.js').catch(function(){})})})})();`;

export default function BootScript() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
