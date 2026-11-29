// Horloge à aiguilles de l'accueil : les aiguilles tournent jusqu'à l'heure à l'ouverture,
// puis la trotteuse avance seconde par seconde avec un petit rebond, comme une montre.
// À côté : l'avancement de la journée de travail (début → fin, réglables dans les Réglages).

function majJournee(){
  if(!$('horlogeEtat')) return;
  const d = new Date(), maintenant = d.getHours() * 60 + d.getMinutes();
  const debut = minutes(reglagesTheme.debut), fin = minutes(reglagesTheme.fin);
  const part = Math.min(1, Math.max(0, (maintenant - debut) / (fin - debut)));
  let etat;
  if(maintenant < debut) etat = `La journée commence dans ${dureeTexte(debut - maintenant)}`;
  else if(maintenant >= fin) etat = 'Journée terminée · bonne soirée';
  else etat = `Il reste ${dureeTexte(fin - maintenant)} de travail`;
  $('horlogeEtat').textContent = etat;
  $('horlogeBarre').style.width = (part * 100).toFixed(1) + '%';
  $('horlogeDebut').textContent = reglagesTheme.debut;
  $('horlogeFin').textContent = reglagesTheme.fin;
  $('carteHorloge').classList.toggle('apres', maintenant >= fin);
}

(function(){
  const reperes = $('horlogeReperes');
  if(!reperes) return;
  reperes.innerHTML = Array.from({ length:12 }, (_, i) =>
    `<line x1="50" y1="${i % 3 ? 8 : 6.5}" x2="50" y2="${i % 3 ? 12 : 15}" transform="rotate(${i * 30} 50 50)" class="${i % 3 ? '' : 'fort'}"/>`).join('');
  const h = $('hHeure'), m = $('hMinute'), s = $('hSeconde'), num = $('horlogeNum');
  let tour = null, minuteur = null;
  // Angles cumulés : l'aiguille ne repart jamais en arrière en passant de 59 à 0
  function angles(){
    const d = new Date(), sec = d.getSeconds(), min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
    return { h:hr * 30, m:min * 6, s:sec * 6, texte:`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
  }
  function poser(a){
    if(tour){ ['h', 'm', 's'].forEach(k => { while(a[k] < tour[k] - 180) a[k] += 360; }); }
    tour = a;
    h.style.transform = `rotate(${a.h}deg)`;
    m.style.transform = `rotate(${a.m}deg)`;
    s.style.transform = `rotate(${a.s}deg)`;
    if(num.textContent !== a.texte){ num.textContent = a.texte; $('horloge').setAttribute('aria-label', 'Il est ' + a.texte); majJournee(); }
  }
  function lancer(){
    clearTimeout(minuteur);
    const suivant = () => { poser(angles()); minuteur = setTimeout(suivant, 1000 - (Date.now() % 1000) + 5); };
    suivant();
  }
  // Ouverture : les aiguilles partent de midi et font un tour jusqu'à l'heure
  tour = { h:0, m:0, s:0 };
  [h, m, s].forEach(el => el.style.transform = 'rotate(0deg)');
  const html = document.documentElement;
  html.classList.add('horloge-depart');
  s.getBoundingClientRect(); // fixe la position de départ avant l'animation
  setTimeout(() => {
    const a = angles(); a.m += 360; a.s += 360; // un tour complet pour la grande aiguille et la trotteuse
    poser(a);
    setTimeout(() => { html.classList.remove('horloge-depart'); lancer(); }, 1600);
  }, 60);
  // Écran caché : on arrête ; au retour, on se recale sur l'heure
  document.addEventListener('visibilitychange', () => {
    if(document.hidden){ clearTimeout(minuteur); }
    else if(!html.classList.contains('horloge-depart')){ html.classList.add('horloge-saut'); tour = null; poser(angles()); setTimeout(() => { html.classList.remove('horloge-saut'); lancer(); }, 50); }
  });
})();
