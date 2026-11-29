// Son du mode Focus :
// 1. L'alarme de fin de Pomodoro (« Réveil » ou « Carillon »), synthétisée sur place : aucun fichier, marche hors ligne.
//    Elle sonne jusqu'à 30 s ou jusqu'au premier toucher de l'écran.
// 2. L'ambiance pendant le travail : musique ou récitation du Coran sur YouTube (ouvre YouTube, l'appli si elle est installée),
//    mes liens YouTube (plusieurs, chacun avec un nom), ou un fichier audio du téléphone lu directement dans l'appli.

// ---------- Alarme ----------
let ctxAudio = null, alarmeMinuteur = null, alarmeFin = null;

// Le navigateur n'autorise le son qu'après un geste : on « réveille » l'audio au toucher de Démarrer
function preparerAudio(){
  try{
    if(!ctxAudio) ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
    if(ctxAudio.state === 'suspended') ctxAudio.resume();
  }catch(_){ ctxAudio = null; }
  return ctxAudio;
}
function note(freq, debut, duree, type, volume){
  const c = ctxAudio, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, debut);
  g.gain.exponentialRampToValueAtTime(volume, debut + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
  o.connect(g).connect(c.destination);
  o.start(debut); o.stop(debut + duree + 0.05);
}
// Une « sonnerie » : 1 seconde de son, rejouée chaque seconde
function sonnerie(){
  const c = ctxAudio, t = c.currentTime + 0.02;
  if(reglagesTheme.alarme === 'carillon'){
    [1046.5, 784, 659.3].forEach((f, i) => note(f, t + i * 0.28, 1.1, 'sine', 0.35)); // do - sol - mi, doux
  } else {
    for(let i = 0; i < 4; i++){ note(2093, t + i * 0.12, 0.08, 'square', 0.12); note(1046.5, t + i * 0.12, 0.08, 'triangle', 0.25); } // bip-bip-bip-bip de réveil
  }
}
const alarmeEnCours = () => !!alarmeMinuteur;
function jouerAlarme(dureeMax){
  if(reglagesTheme.alarme === 'aucune' || !preparerAudio()) return;
  arreterAlarme();
  const ambiance = $('ambianceAudio');
  if(ambiance && !ambiance.paused){ ambiance.pause(); ambiance.dataset.reprendre = '1'; }
  sonnerie();
  const pas = reglagesTheme.alarme === 'carillon' ? 2000 : 1000;
  alarmeMinuteur = setInterval(sonnerie, pas);
  alarmeFin = setTimeout(arreterAlarme, dureeMax || 30000);
  $('focusAlarmeStop').hidden = false;
  // Le premier toucher (n'importe où) coupe l'alarme
  setTimeout(() => document.addEventListener('pointerdown', arreterAlarme, { once:true }), 300);
}
function arreterAlarme(){
  clearInterval(alarmeMinuteur); clearTimeout(alarmeFin);
  alarmeMinuteur = alarmeFin = null;
  document.removeEventListener('pointerdown', arreterAlarme);
  if($('focusAlarmeStop')) $('focusAlarmeStop').hidden = true;
}

// ---------- Ambiance ----------
// Recherches YouTube : toujours à jour, et c'est l'utilisateur qui choisit la vidéo
const AMBIANCES = [
  { id:'lofi',          groupe:'Musique', nom:'Lo-fi pour se concentrer', q:'lofi concentration travail' },
  { id:'piano',         groupe:'Musique', nom:'Piano calme',              q:'piano calme concentration' },
  { id:'nature',        groupe:'Musique', nom:'Pluie et nature',          q:'bruit de pluie concentration' },
  { id:'jazz',          groupe:'Musique', nom:'Jazz doux',                q:'jazz doux travail' },
  { id:'coran-alafasy', groupe:'Coran',   nom:'Mishary Alafasy',          q:'Coran complet Mishary Alafasy' },
  { id:'coran-basit',   groupe:'Coran',   nom:'Abdul Basit Abdul Samad',  q:'Coran Abdul Basit Abdul Samad' },
  { id:'coran-ghamdi',  groupe:'Coran',   nom:'Saad Al-Ghamdi',           q:'Coran Saad Al Ghamdi' },
  { id:'coran-maher',   groupe:'Coran',   nom:'Maher Al-Muaiqly',         q:'Coran Maher Al Muaiqly' },
  { id:'coran-sudais',  groupe:'Coran',   nom:'Abdul Rahman Al-Sudais',   q:'Coran Abdul Rahman Al Sudais' },
  { id:'coran-baqara',  groupe:'Coran',   nom:'Sourate Al-Baqara',        q:'Sourate Al Baqara' },
  { id:'coran-kahf',    groupe:'Coran',   nom:'Sourate Al-Kahf',          q:'Sourate Al Kahf' }
];
const AUCUNE = { id:'aucune', nom:'Sans ambiance' }, FICHIER = { id:'fichier', nom:'Un fichier du téléphone' };
// Toutes les ambiances, y compris mes liens (id « lien-<id> »)
function toutesAmbiances(){
  return [AUCUNE, ...AMBIANCES, ...reglagesTheme.liens.map(l => ({ id:'lien-' + l.id, groupe:'Mes liens', nom:l.nom, url:l.url, perso:l.id })), FICHIER];
}
const ambianceActuelle = () => toutesAmbiances().find(a => a.id === reglagesTheme.ambiance) || AUCUNE;
const urlAmbiance = a => a.q ? 'https://www.youtube.com/results?search_query=' + encodeURIComponent(a.q) : (a.url || '');

// Ajoute un lien (depuis le Focus ou les Réglages). Renvoie le lien créé, ou null si refusé.
function ajouterLien(nom, url){
  url = (url || '').trim(); nom = (nom || '').replace(/\s+/g, ' ').trim();
  if(!lienYoutube(url)){ toast('Ce n\'est pas un lien YouTube (youtube.com ou youtu.be)', 'alerte'); return null; }
  if(reglagesTheme.liens.length >= MAX_LIENS){ toast(`${MAX_LIENS} liens au maximum`, 'alerte'); return null; }
  if(reglagesTheme.liens.some(l => l.url === url)){ toast('Ce lien est déjà enregistré', 'alerte'); return null; }
  const lien = { id:'l' + Date.now().toString(36), nom:(nom || `Lien ${reglagesTheme.liens.length + 1}`).slice(0, 40), url:url.slice(0, 300) };
  reglagesTheme.liens.push(lien);
  enregistrerTheme(); majAmbiance();
  toast(`« ${lien.nom} » ajouté`, 'succes');
  return lien;
}
function supprimerLien(id){
  const l = reglagesTheme.liens.find(x => x.id === id);
  if(!l || !confirm(`Supprimer le lien « ${l.nom} » ?`)) return;
  reglagesTheme.liens = reglagesTheme.liens.filter(x => x.id !== id);
  if(reglagesTheme.ambiance === 'lien-' + id) reglagesTheme.ambiance = 'aucune';
  enregistrerTheme(); majAmbiance();
  toast('Lien supprimé');
}

function majAmbiance(){
  // Liste déroulante du Focus, regroupée : Musique, Coran, Mes liens, puis « ajouter » et « fichier »
  const sel = $('ambianceChoix'), a = ambianceActuelle(), audio = $('ambianceAudio');
  const opt = x => `<option value="${x.id}">${echapper(x.nom)}</option>`;
  const groupes = {};
  toutesAmbiances().forEach(x => { if(x.groupe) (groupes[x.groupe] = groupes[x.groupe] || []).push(x); });
  sel.innerHTML = opt(AUCUNE)
    + Object.entries(groupes).map(([g, l]) => `<optgroup label="${g}">${l.map(opt).join('')}</optgroup>`).join('')
    + `<optgroup label="À moi"><option value="ajouter">＋ Ajouter un lien YouTube…</option>${opt(FICHIER)}</optgroup>`;
  sel.value = a.id;
  const lecture = a.id === 'fichier' && audio.getAttribute('src') && !audio.paused;
  $('ambianceLancer').hidden = a.id === 'aucune';
  $('ambianceLancer').textContent = a.id === 'fichier' ? (lecture ? 'Pause' : (audio.getAttribute('src') ? 'Lire' : 'Choisir')) : 'YouTube ↗';
  $('ambianceSuppr').hidden = !a.perso;
  $('ambianceAide').textContent =
      a.id === 'aucune' ? ''
    : a.id === 'fichier' ? (audio.dataset.nom ? `♪ ${audio.dataset.nom} · lu dans l'appli, en boucle` : 'Choisis un morceau ou une récitation enregistré sur le téléphone.')
    : a.perso ? 'Ton lien s\'ouvre dans YouTube. Le minuteur continue pendant ce temps.'
    : 'Ouvre YouTube sur cette recherche. Le minuteur continue ; reviens ici pour l\'alarme.';
  majListeLiens();
}
// Réglages : la liste de mes liens (ouvrir, supprimer)
function majListeLiens(){
  const zone = $('liensYt');
  if(!zone) return;
  zone.innerHTML = reglagesTheme.liens.length
    ? reglagesTheme.liens.map(l => `<div class="lien-yt" data-lien="${l.id}">
        <span class="lien-yt-nom">${echapper(l.nom)}</span>
        <a class="lien-yt-ouvrir" href="${echapper(l.url)}" target="_blank" rel="noopener" aria-label="Ouvrir ${echapper(l.nom)} sur YouTube">↗</a>
        <button type="button" class="lien-yt-suppr" data-lien-suppr="${l.id}" aria-label="Supprimer ${echapper(l.nom)}">${ic('poubelle')}</button></div>`).join('')
    : '<div class="aide">Aucun lien pour l\'instant. Ajoute tes sourates, playlists ou morceaux préférés.</div>';
}
function lancerAmbiance(){
  const a = ambianceActuelle(), audio = $('ambianceAudio');
  if(a.id === 'fichier'){
    if(!audio.getAttribute('src')){ $('ambianceFichier').click(); return; }
    if(audio.paused) audio.play().catch(() => toast('Lecture impossible', 'alerte')); else audio.pause();
    return;
  }
  const url = urlAmbiance(a);
  if(!url) return;
  if(!navigator.onLine){ toast('Pas de connexion : YouTube est indisponible', 'alerte'); return; }
  window.open(url, '_blank', 'noopener');
}
function montrerAjoutFocus(oui){
  $('ambianceAjout').hidden = !oui;
  if(oui){ $('ambianceNom').value = ''; $('ambianceUrl').value = ''; $('ambianceNom').focus(); }
}

(function(){
  const sel = $('ambianceChoix');
  sel.addEventListener('change', () => {
    if(sel.value === 'ajouter'){ sel.value = ambianceActuelle().id; montrerAjoutFocus(true); return; }
    montrerAjoutFocus(false);
    reglagesTheme.ambiance = sel.value;
    enregistrerTheme(); majAmbiance();
    if(sel.value === 'fichier' && !$('ambianceAudio').getAttribute('src')) $('ambianceFichier').click();
  });
  // Ajouter un lien depuis le Focus : il devient l'ambiance choisie
  $('ambianceAjout').addEventListener('submit', e => {
    e.preventDefault();
    const l = ajouterLien($('ambianceNom').value, $('ambianceUrl').value);
    if(!l) return;
    reglagesTheme.ambiance = 'lien-' + l.id;
    enregistrerTheme(); montrerAjoutFocus(false); majAmbiance();
  });
  $('ambianceAnnuler').addEventListener('click', () => montrerAjoutFocus(false));
  $('ambianceSuppr').addEventListener('click', () => { const a = ambianceActuelle(); if(a.perso) supprimerLien(a.perso); });
  // Ajouter / supprimer depuis les Réglages
  $('reglageLienAjout').addEventListener('submit', e => {
    e.preventDefault();
    if(ajouterLien($('reglageLienNom').value, $('reglageLienUrl').value)){ $('reglageLienNom').value = ''; $('reglageLienUrl').value = ''; }
  });
  $('liensYt').addEventListener('click', e => { const b = e.target.closest('[data-lien-suppr]'); if(b) supprimerLien(b.dataset.lienSuppr); });

  $('ambianceLancer').addEventListener('click', lancerAmbiance);
  $('ambianceFichier').addEventListener('change', e => {
    const f = e.target.files[0], audio = $('ambianceAudio');
    if(!f) return;
    if(audio.dataset.url) URL.revokeObjectURL(audio.dataset.url);
    audio.dataset.url = URL.createObjectURL(f);
    audio.dataset.nom = f.name.replace(/\.[^.]+$/, '').slice(0, 60);
    audio.src = audio.dataset.url;
    audio.play().catch(() => {});
    e.target.value = '';
  });
  ['play', 'pause'].forEach(ev => $('ambianceAudio').addEventListener(ev, majAmbiance));
  majAmbiance();
})();
