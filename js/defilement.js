// Défilement « chic » (module commun aux applis Tâches et Budget) :
// 1. Le grand titre s'efface en douceur et glisse un peu moins vite que la page (effet de profondeur).
// 2. Quand il sort de l'écran, une barre compacte et floutée apparaît en haut (logo + nom de l'écran).
//    La toucher ramène en haut de la page, en glissant.
// 3. Les blocs situés plus bas apparaissent en glissant quand on arrive dessus (un léger décalage entre eux).
// Réglage : l'attribut data-reveler de la balise <script> donne les blocs à animer (sélecteur CSS).
// Si le téléphone demande moins d'animations, seule la barre compacte est gardée.
(function(){
  const header = document.querySelector('header');
  if(!header) return;
  const html = document.documentElement;
  const script = document.currentScript;
  const SELECTEUR = (script && script.dataset.reveler) || '';
  const calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Barre compacte ----------
  const logo = document.querySelector('[data-logo-defil]');
  const barre = document.createElement('button');
  barre.type = 'button';
  barre.className = 'barre-compacte';
  barre.setAttribute('aria-label', 'Revenir en haut de la page');
  barre.tabIndex = -1;
  barre.innerHTML = (logo ? `<img src="${logo.getAttribute('src')}" alt="" width="26" height="26">` : '')
    + '<span class="bc-titre"></span><svg class="bc-haut" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg>';
  document.body.appendChild(barre);
  const titreEl = barre.querySelector('.bc-titre');
  // Nom de l'écran : le titre de la vue (Tâches) ou l'onglet actif (Budget)
  function titre(){
    const t = document.getElementById('titreVue');
    if(t && t.textContent.trim()) return t.textContent.trim();
    const n = document.querySelector('.nav-btn.actif .nav-txt');
    return n ? n.textContent.trim() : document.title;
  }

  let attente = false, compact = false, scanner = () => {};
  function maj(){
    attente = false;
    const y = window.scrollY || 0, h = header.offsetTop + header.offsetHeight;
    if(!calme) html.style.setProperty('--defil', Math.min(1, Math.max(0, y / Math.max(1, h))).toFixed(3));
    const c = y > h - 8;
    if(c !== compact){
      compact = c;
      html.classList.toggle('defile', c);
      barre.tabIndex = c ? 0 : -1;
      if(c) titreEl.textContent = titre();
    }
  }
  // Une mise à jour par image ; filet de 60 ms si les images sont suspendues (onglet en arrière-plan, économie d'énergie)
  const demander = () => { if(attente) return; attente = true; requestAnimationFrame(maj); setTimeout(() => { if(attente) maj(); }, 60); };
  window.addEventListener('scroll', demander, { passive:true });
  window.addEventListener('resize', demander, { passive:true });
  // Retour en haut : glissement maison (départ rapide, arrivée tout en douceur), plus fiable que le « smooth » du navigateur
  function remonter(){
    const depart = window.scrollY, duree = Math.min(900, 380 + depart * 0.25), t0 = performance.now();
    if(calme || depart < 4){ window.scrollTo(0, 0); return; }
    const filet = setTimeout(() => window.scrollTo(0, 0), duree + 400); // au cas où l'animation serait suspendue
    const pas = t => {
      const p = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - p, 4); // courbe « ease-out quart »
      window.scrollTo(0, Math.round(depart * (1 - e)));
      if(p < 1) requestAnimationFrame(pas); else clearTimeout(filet);
    };
    requestAnimationFrame(pas);
  }
  barre.addEventListener('click', remonter);
  // Changement d'onglet : le nom dans la barre suit, et les blocs du nouvel onglet sont préparés
  document.addEventListener('click', () => setTimeout(() => { if(compact) titreEl.textContent = titre(); demander(); scanner(); }, 60));
  maj();

  // ---------- Blocs qui apparaissent en glissant ----------
  if(calme || !SELECTEUR || !('IntersectionObserver' in window)) return;
  const traites = new WeakSet();
  const io = new IntersectionObserver(entrees => {
    let rang = 0;
    entrees.forEach(e => {
      if(!e.isIntersecting) return;
      e.target.style.transitionDelay = Math.min(rang++ * 70, 280) + 'ms'; // léger décalage entre blocs voisins
      e.target.classList.add('rv-vu');
      io.unobserve(e.target);
      setTimeout(() => { e.target.classList.remove('rv', 'rv-vu'); e.target.style.transitionDelay = ''; }, 1200);
    });
  }, { rootMargin:'0px 0px -8% 0px', threshold:0 });
  scanner = function(){
    document.querySelectorAll(SELECTEUR).forEach(el => {
      if(traites.has(el)) return;
      traites.add(el);
      const r = el.getBoundingClientRect();
      // Déjà à l'écran, ou caché (onglet inactif) : rien à animer
      if(!r.height || (r.top < window.innerHeight && r.bottom > 0)) return;
      el.classList.add('rv');
      io.observe(el);
    });
  };
  let prevu = false;
  new MutationObserver(() => { if(!prevu){ prevu = true; setTimeout(() => { prevu = false; scanner(); }, 30); } })
    .observe(document.body, { childList:true, subtree:true });
  setTimeout(scanner, 50);
})();
