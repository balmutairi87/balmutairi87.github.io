/* صافرة: تطبيق نتائج مباشرة. بلا مكتبات. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';
const arr = x => Array.isArray(x) ? x.filter(Boolean) : [];
const DEMO = window.SAFIRA_DEMO || null;

/* ---------- تخزين ---------- */
const mem = {};
const load = (k, d) => { try { const v = localStorage.getItem('safira.' + k); return v ? JSON.parse(v) : d; } catch { return k in mem ? mem[k] : d; } };
const save = (k, v) => { mem[k] = v; try { localStorage.setItem('safira.' + k, JSON.stringify(v)); } catch {} };
const S = {
  fav: load('fav', { t: {}, l: {}, m: {} }),
  set: Object.assign({ theme: 'dark', on: false, sound: true, goal: true, red: true, start: true, half: false, end: true, lineup: true }, load('set', {})),
  preds: load('preds', {}), uid: load('uid', null), name: load('name', ''), groups: load('groups', []),
  sport: 'soccer', day: 0, live: false, sub: {}, q: ''
};
if (!S.uid) { S.uid = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); save('uid', S.uid); }

/* ---------- الرياضات والبطولات ---------- */
const SPORTS = [['soccer', 'كرة قدم'], ['basketball', 'سلة'], ['tennis', 'تنس'], ['football', 'كرة أمريكية'], ['baseball', 'بيسبول'], ['hockey', 'هوكي'], ['rugby', 'رقبي']];
const OTHER = {
  basketball: [['nba', 'الدوري الأمريكي NBA'], ['wnba', 'WNBA للسيدات'], ['mens-college-basketball', 'الجامعات الأمريكية']],
  tennis: [['atp', 'تنس الرجال ATP'], ['wta', 'تنس السيدات WTA']],
  football: [['nfl', 'الدوري الأمريكي NFL'], ['college-football', 'الجامعات الأمريكية']],
  baseball: [['mlb', 'الدوري الأمريكي MLB']], hockey: [['nhl', 'دوري الهوكي NHL']],
  rugby: [['180659', 'الأمم الستة'], ['267979', 'الدوري الإنجليزي للرقبي'], ['270557', 'البطولة المتحدة للرقبي'], ['270559', 'دوري فرنسا للرقبي'], ['271937', 'كأس أبطال أوروبا للرقبي'], ['242041', 'سوبر رقبي'], ['164205', 'كأس العالم للرقبي']]
};
/* slug, اسم عربي, نمط الاسم الإنجليزي */
const LG = [
  ['ksa.1', 'دوري روشن السعودي', /saudi pro/i], ['ksa.kings.cup', 'كأس الملك', /king'?s cup/i],
  ['uefa.champions', 'دوري أبطال أوروبا', /uefa champions league(?!.*women)/i], ['uefa.europa', 'الدوري الأوروبي', /uefa europa league/i], ['uefa.europa.conf', 'دوري المؤتمر الأوروبي', /conference league/i],
  ['esp.1', 'الدوري الإسباني', /(spanish )?la ?liga(?! 2)|spanish primera/i], ['eng.1', 'الدوري الإنجليزي', /english premier/i], ['ita.1', 'الدوري الإيطالي', /italian serie a|^serie a$/i], ['ger.1', 'الدوري الألماني', /german bundesliga$|^bundesliga$/i], ['fra.1', 'الدوري الفرنسي', /ligue 1/i],
  ['afc.champions', 'دوري أبطال آسيا للنخبة', /afc champions league elite|afc champions league$/i], ['afc.cup', 'دوري أبطال آسيا 2', /afc champions league two|afc cup/i], ['afc.asian.cup', 'كأس آسيا', /asian cup(?!.*qual)/i],
  ['fifa.world', 'كأس العالم', /fifa world cup$/i], ['fifa.worldq.afc', 'تصفيات آسيا لكأس العالم', /world cup qualif.*afc/i], ['fifa.cwc', 'كأس العالم للأندية', /club world cup/i], ['caf.nations', 'كأس أمم أفريقيا', /africa.* cup of nations$/i], ['caf.champions', 'دوري أبطال أفريقيا', /caf champions/i],
  ['uefa.euro', 'أمم أوروبا', /european championship$|uefa euro$/i], ['uefa.nations', 'دوري الأمم الأوروبية', /uefa nations/i], ['conmebol.america', 'كوبا أمريكا', /copa am[eé]rica$/i],
  ['esp.copa_del_rey', 'كأس ملك إسبانيا', /copa del rey/i], ['esp.super_cup', 'السوبر الإسباني', /spanish super/i], ['eng.fa', 'كأس الاتحاد الإنجليزي', /fa cup/i], ['eng.league_cup', 'كأس الرابطة الإنجليزية', /carabao|efl cup|league cup$/i], ['ita.coppa_italia', 'كأس إيطاليا', /coppa italia/i], ['ger.dfb_pokal', 'كأس ألمانيا', /dfb/i], ['fra.coupe_de_france', 'كأس فرنسا', /coupe de france/i],
  ['eng.2', 'التشامبيونشيب', /efl championship|english league championship/i], ['esp.2', 'الدرجة الثانية الإسبانية', /la ?liga 2|segunda/i], ['ned.1', 'الدوري الهولندي', /eredivisie/i], ['por.1', 'الدوري البرتغالي', /portuguese|primeira liga/i], ['tur.1', 'الدوري التركي', /turkish/i], ['bel.1', 'الدوري البلجيكي', /belgian/i], ['sco.1', 'الدوري الإسكتلندي', /scottish premiership|spfl premiership/i], ['gre.1', 'الدوري اليوناني', /greek/i],
  ['usa.1', 'الدوري الأمريكي MLS', /^mls|major league soccer/i], ['bra.1', 'الدوري البرازيلي', /brazil.*serie a|brasileir/i], ['arg.1', 'الدوري الأرجنتيني', /argentin/i], ['mex.1', 'الدوري المكسيكي', /liga mx|mexican/i], ['conmebol.libertadores', 'كوبا ليبرتادوريس', /libertadores/i],
  ['aus.1', 'الدوري الأسترالي', /a-league men|australian/i], ['jpn.1', 'الدوري الياباني', /j\.?league|japanese/i], ['ind.1', 'الدوري الهندي', /indian super/i], ['fifa.friendly', 'مباريات ودية دولية', /international friendly/i], ['club.friendly', 'وديات الأندية', /club friendly/i]
].map((x, i) => ({ slug: x[0], name: x[1], re: x[2], ord: i }));
const lgBySlug = Object.fromEntries(LG.map(l => [l.slug, l]));
const AR = Object.fromEntries(`Al Nassr=النصر|Al Hilal=الهلال|Al Ittihad=الاتحاد|Al Ahli=الأهلي|Al Shabab=الشباب|Al Riyadh=الرياض|Al Ettifaq=الاتفاق|Al Taawoun=التعاون|Al Fateh=الفتح|Al Fayha=الفيحاء|Al Khaleej=الخليج|Al Raed=الرائد|Damac=ضمك|Al Qadsiah=القادسية|Al Okhdood=الأخدود|Al Kholood=الخلود|Al Hazem=الحزم|Al Najma=النجمة|Neom SC=نيوم|NEOM=نيوم|Barcelona=برشلونة|Real Madrid=ريال مدريد|Atlético Madrid=أتلتيكو مدريد|Sevilla=إشبيلية|Real Betis=ريال بيتيس|Valencia=فالنسيا|Villarreal=فياريال|Athletic Club=أتلتيك بلباو|Real Sociedad=ريال سوسيداد|Celta Vigo=سيلتا فيغو|Getafe=خيتافي|Girona=جيرونا|Osasuna=أوساسونا|Mallorca=مايوركا|Espanyol=إسبانيول|Rayo Vallecano=رايو فاليكانو|Alavés=ألافيس|Levante=ليفانتي|Elche=إلتشي|Arsenal=أرسنال|Liverpool=ليفربول|Manchester City=مانشستر سيتي|Manchester United=مانشستر يونايتد|Chelsea=تشيلسي|Tottenham Hotspur=توتنهام|Newcastle United=نيوكاسل|Aston Villa=أستون فيلا|Everton=إيفرتون|West Ham United=وست هام|Fulham=فولهام|Brentford=برينتفورد|Crystal Palace=كريستال بالاس|Brighton & Hove Albion=برايتون|AFC Bournemouth=بورنموث|Wolverhampton Wanderers=ولفرهامبتون|Nottingham Forest=نوتنغهام فورست|Leeds United=ليدز|Burnley=بيرنلي|Sunderland=سندرلاند|Ipswich Town=إبسويتش|Leicester City=ليستر|Southampton=ساوثهامبتون|Juventus=يوفنتوس|AC Milan=ميلان|Internazionale=إنتر|Napoli=نابولي|AS Roma=روما|Lazio=لاتسيو|Atalanta=أتالانتا|Fiorentina=فيورنتينا|Bologna=بولونيا|Torino=تورينو|Como=كومو|Bayern Munich=بايرن ميونخ|Borussia Dortmund=دورتموند|Bayer Leverkusen=ليفركوزن|RB Leipzig=لايبزيغ|Eintracht Frankfurt=فرانكفورت|VfB Stuttgart=شتوتغارت|Paris Saint-Germain=باريس سان جيرمان|Marseille=مارسيليا|Lyon=ليون|AS Monaco=موناكو|Lille=ليل|Nice=نيس|Ajax Amsterdam=أياكس|PSV Eindhoven=آيندهوفن|Feyenoord Rotterdam=فينورد|Benfica=بنفيكا|FC Porto=بورتو|Sporting CP=سبورتينغ لشبونة|Galatasaray=غلطة سراي|Fenerbahce=فنربخشة|Besiktas=بشكتاش|Celtic=سلتيك|Rangers=رينجرز|Inter Miami CF=إنتر ميامي|Al Sadd=السد|Al Duhail=الدحيل|Al Gharafa=الغرافة|Al Ain=العين|Al Wahda=الوحدة|Al Wasl=الوصل|Kuwait=الكويت|Saudi Arabia=السعودية|Qatar=قطر|United Arab Emirates=الإمارات|Bahrain=البحرين|Oman=عُمان|Iraq=العراق|Jordan=الأردن|Egypt=مصر|Morocco=المغرب|Algeria=الجزائر|Tunisia=تونس|Syria=سوريا|Lebanon=لبنان|Palestine=فلسطين|Yemen=اليمن|Libya=ليبيا|Sudan=السودان|Spain=إسبانيا|France=فرنسا|Germany=ألمانيا|Italy=إيطاليا|England=إنجلترا|Portugal=البرتغال|Netherlands=هولندا|Belgium=بلجيكا|Croatia=كرواتيا|Brazil=البرازيل|Argentina=الأرجنتين|Uruguay=الأوروغواي|Colombia=كولومبيا|Mexico=المكسيك|United States=أمريكا|Japan=اليابان|South Korea=كوريا الجنوبية|Iran=إيران|Australia=أستراليا|Turkey=تركيا|Senegal=السنغال|Nigeria=نيجيريا|Ghana=غانا|Cameroon=الكاميرون|Ivory Coast=ساحل العاج`.split('|').map(p => p.split('=')));
const tn = n => AR[n] || AR[String(n || '').replace(/ (FC|SC|CF)$/, '')] || n || '';
const norm = s => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '');

/* ---------- البيانات ---------- */
const HOST = 'https://site.api.espn.com/';
const cache = new Map();
let viaProxy = true;
async function get(path, ttl = 15000) {
  const c = cache.get(path);
  if (c && Date.now() - c.at < ttl) return c.p;
  const p = (async () => {
    if (DEMO) return DEMO(path);
    if (viaProxy) {
      const r = await fetch('/api/feed?p=' + encodeURIComponent(path)).catch(() => null);
      if (r && r.ok && /json/.test(r.headers.get('content-type') || '')) return r.json();
      if (r && r.status === 404 && !/json/.test(r.headers.get('content-type') || '')) viaProxy = false;
    }
    const r = await fetch(HOST + path);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  })();
  cache.set(path, { at: Date.now(), p });
  p.catch(() => cache.delete(path));
  if (cache.size > 80) cache.delete(cache.keys().next().value);
  return p;
}
const site = (sp, lg, rest) => `apis/site/v2/sports/${sp}/${lg}/${rest}`;
const dayDate = o => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + o); return d; };
const etFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
const etDay = d => etFmt.format(d).replace(/-/g, '');
const sameDay = (iso, o) => { const a = dayDate(o), b = dayDate(o + 1), t = +new Date(iso); return t >= +a && t < +b; };
const scoreOf = s => s && typeof s === 'object' ? (s.displayValue ?? s.value) : s;

function leagueOf(ev, c) {
  const raw = c.altGameNote || ev.league?.name || String(ev.season?.slug || '').replace(/^\d{4}(-\d{2,4})?-/, '').replace(/-/g, ' ') || 'بطولة';
  const base = raw.split(/,| - /)[0].trim();
  const hit = LG.find(l => l.re.test(base));
  return hit ? { key: hit.slug, slug: hit.slug, name: hit.name, ord: hit.ord } : { key: base, slug: '', name: base, ord: 500 };
}
function side(c, sport) {
  const t = c.team || {}, a = c.athlete;
  return { id: String(t.id || c.id || a?.id || ''), name: a ? a.displayName : tn(t.displayName || t.name), raw: a ? a.displayName : (t.displayName || t.name || ''), abbr: t.abbreviation || '', logo: safeUrl(a ? a.flag?.href : (t.logo || t.logos?.[0]?.href)),
    score: scoreOf(c.score), win: !!c.winner, sets: arr(c.linescores).map(x => x.displayValue ?? x.value) , pens: c.shootoutScore, form: c.form || '' };
}
function normEv(ev, c, sport, lg) {
  const cs = arr(c.competitors); if (cs.length < 2) return null;
  const h = cs.find(x => x.homeAway === 'home') || cs[0], a = cs.find(x => x !== h);
  const st = c.status || ev.status || {}, ty = st.type || {};
  const m = { id: String(sport === 'tennis' ? c.id : ev.id), sport, lg, t: c.date || c.startDate || ev.date, state: ty.state || 'pre', tname: ty.name || '', clock: st.displayClock || '', period: st.period, desc: ty.shortDetail || ty.description || '', home: side(h, sport), away: side(a, sport), venue: c.venue?.fullName || ev.venue?.displayName || '', details: arr(c.details), round: c.round?.displayName || '' };
  if (sport === 'tennis') for (const [x, y] of [[m.home, m.away], [m.away, m.home]]) x.score = x.sets.filter((v, i) => { const o = y.sets[i]; return (+v >= 6 || +o >= 6) && +v > +o && (Math.abs(v - o) > 1 || +v === 7); }).length;
  for (const d of m.details) if (d.redCard) { const s = String(d.team?.id) === m.home.id ? m.home : m.away; s.red = (s.red || 0) + 1; }
  return m;
}
const known = new Map();
async function matches(sport, off, ttl) {
  const days = [...new Set([etDay(dayDate(off)), etDay(new Date(+dayDate(off + 1) - 1))])];
  const srcs = sport === 'soccer' ? [['all', '']] : OTHER[sport];
  ttl = ttl || (off === 0 ? 15000 : 600000);
  let ok = 0, err;
  const out = new Map();
  await Promise.all(srcs.flatMap(([lg, nm], i) => (sport === 'tennis' ? days.slice(-1) : days).map(async d => {
    try {
      const j = await get(site(sport, lg, `scoreboard?dates=${d}&limit=400`), ttl); ok++;
      for (const ev of arr(j.events)) {
        const comps = sport === 'tennis' ? arr(ev.groupings).flatMap(g => arr(g.competitions)) : arr(ev.competitions).slice(0, 1);
        for (const c of comps) {
          const L = sport === 'soccer' ? leagueOf(ev, c) : sport === 'tennis' ? { key: lg + ev.id, slug: lg, name: `${ev.name || nm}`, ord: i } : { key: lg, slug: lg, name: nm, ord: i };
          const m = normEv(ev, c, sport, L);
          if (m && sameDay(m.t, off)) { out.set(m.id, m); known.set(m.id, m); }
        }
      }
    } catch (e) { err = e; }
  })));
  if (!ok) throw err || new Error('no data');
  return [...out.values()].sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
}

/* ---------- واجهة ---------- */
const I = {
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg>',
  ball: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v14M3 12h18"/></svg>',
  cup: '<svg viewBox="0 0 24 24"><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 15v4M8 20h8"/></svg>',
  game: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/></svg>',
  news: '<svg viewBox="0 0 24 24"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 7.5L12 4l4 3.5M5 12v8h14v-8"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'
};
const crest = s => s.logo ? `<img class="crest" src="${esc(s.logo)}" alt="" loading="lazy">` : `<i class="crest no" aria-hidden="true">${esc((s.name || '؟').replace(/^ال/, '').slice(0, 2))}</i>`;
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG') t.style.visibility = 'hidden'; }, true);
const time = iso => new Date(iso).toLocaleTimeString('ar-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
const dstr = iso => new Date(iso).toLocaleDateString('ar-u-nu-latn', { weekday: 'short', day: 'numeric', month: 'short' });
function status(m) {
  if (/POSTPONED/.test(m.tname)) return 'مؤجلة'; if (/CANCEL|ABANDON/.test(m.tname)) return 'ألغيت'; if (/SUSPEND|DELAY/.test(m.tname)) return 'متوقفة';
  if (m.state === 'pre') return time(m.t);
  if (m.state === 'post') return /PEN/.test(m.tname) ? 'بركلات الترجيح' : /AET|EXTRA/.test(m.tname) ? 'بعد التمديد' : 'انتهت';
  if (/HALFTIME/.test(m.tname)) return 'استراحة';
  if (m.sport === 'soccer') return m.clock ? `\u2066${m.clock}\u2069` : 'مباشر';
  if (m.sport === 'tennis') return 'مباشر';
  return m.desc || 'مباشر';
}
const last = {};
function plate(m, w) { const v = m.state === 'pre' ? '-' : (m[w].score ?? '-'), k = m.id + w, f = k in last && last[k] !== v && m.state === 'in'; last[k] = v; return `<span class="pl${f ? ' flip' : ''}">${esc(v)}</span>`; }
const isFav = m => !!(S.fav.m[m.id] || S.fav.t[m.sport + ':' + m.home.id] || S.fav.t[m.sport + ':' + m.away.id]);
const hrefM = m => `#/m/${m.sport}/${encodeURIComponent(m.lg.slug || 'all')}/${m.id}`;
function rowM(m) {
  const t = (s, o) => `<span class="tm ${m.state === 'post' ? (s.win ? 'w' : o.win ? 'l' : '') : ''}">${crest(s)}<span>${esc(s.name)}</span>${s.red ? `<i class="rc">${s.red}</i>` : ''}${s.pens != null ? `<small>(${esc(s.pens)})</small>` : ''}</span>`;
  const on = !!S.fav.m[m.id], fin = m.state === 'pre' ? 'pre' : m.state === 'post' ? 'done' : '';
  return `<div class="m ${fin}"><button class="go" data-go="${esc(hrefM(m))}"><span class="st ${m.state === 'in' ? 'live' : ''}">${esc(status(m))}</span><span class="tms">${t(m.home, m.away)}${t(m.away, m.home)}</span><span class="plates">${plate(m, 'home')}${plate(m, 'away')}</span></button><button class="star ${on ? 'on' : ''}" data-act="favm" data-id="${esc(m.id)}" aria-pressed="${on}" aria-label="متابعة ${esc(m.home.name)} و${esc(m.away.name)}">${I.star}</button></div>`;
}
function groupsHtml(ms) {
  const g = new Map(); for (const m of ms) { if (!g.has(m.lg.key)) g.set(m.lg.key, { lg: m.lg, sport: m.sport, ms: [] }); g.get(m.lg.key).ms.push(m); }
  const fav = x => S.fav.l[x.lg.slug] ? -1000 : 0;
  return [...g.values()].sort((a, b) => fav(a) + a.lg.ord - fav(b) - b.lg.ord).map(x => (x.sport === 'soccer' && x.lg.slug ? `<button class="lg" data-go="#/l/${esc(x.lg.slug)}"><span>${esc(x.lg.name)}</span><small>الترتيب</small></button>` : `<div class="lg"><span>${esc(x.lg.name)}</span></div>`) + x.ms.map(rowM).join('')).join('');
}
const empty = (a, b, btn = '') => `<div class="empty"><b>${a}</b>${b}${btn ? `<div class="act" style="justify-content:center">${btn}</div>` : ''}</div>`;
const LOAD = '<div class="load" role="progressbar" aria-label="جاري التحميل"></div>';
const FAIL = empty('ما وصلت البيانات', 'تأكد من الإنترنت وجرب مرة ثانية.', '<button class="btn" data-act="retry">إعادة المحاولة</button>');
const bar = (title, btns = '', back) => `<div class="bar">${back ? `<button class="ib" data-act="back" aria-label="رجوع">${I.back}</button>` : ''}<h1>${esc(title)}</h1>${btns}</div>`;
const tabsBar = (key, list) => `<div class="scroll sub">${list.map(([k, n]) => `<button class="${(S.sub[key] || list[0][0]) === k ? 'on' : ''}" data-act="sub" data-k="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;
const STD = `<button class="ib" data-go="#/search" aria-label="بحث">${I.search}</button><button class="ib" data-go="#/settings" aria-label="الإعدادات">${I.gear}</button>`;
let route = [], tick = 0;
const put = (top, html, my) => { if (my !== tick) return false; if (top != null) $('#top').innerHTML = top; $('#view').innerHTML = html; return true; };
function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => e.className = '', 3800); }

/* ---------- الشاشات ---------- */
const V = {};
V.home = async my => {
  const days = []; for (let i = -7; i <= 7; i++) { const d = dayDate(i); days.push(`<button class="${i === S.day ? 'on' : ''}" data-act="day" data-v="${i}">${i === 0 ? 'اليوم' : i === -1 ? 'أمس' : i === 1 ? 'باكر' : d.toLocaleDateString('ar', { weekday: 'short' })}<b>${d.getDate()}/${d.getMonth() + 1}</b></button>`); }
  const top = bar('صافرة', STD) + `<div class="scroll sports">${SPORTS.map(([k, n]) => `<button class="${k === S.sport ? 'on' : ''}" data-act="sport" data-v="${k}">${n}</button>`).join('')}</div><div class="scroll days">${days.join('')}</div>`;
  if (!V.home.same || V.home.same !== S.sport + S.day) { put(top, LOAD, my); $('.days .on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  const ms = await matches(S.sport, S.day); V.home.same = S.sport + S.day;
  const live = ms.filter(m => m.state === 'in').length, list = S.live ? ms.filter(m => m.state === 'in') : ms;
  const sl = $('.days')?.scrollLeft;
  const fav = list.filter(isFav);
  if (!put(null, `<div class="filters"><button class="chip ${S.live ? '' : 'on'}" data-act="live" data-v="">الكل ${ms.length}</button><button class="chip ${S.live ? 'on' : ''}" data-act="live" data-v="1">مباشر الآن ${live}</button></div>` +
    (fav.length ? `<div class="lg"><span>متابعتي</span></div>${fav.map(rowM).join('')}` : '') +
    (list.length ? groupsHtml(list.filter(m => !isFav(m))) : S.live ? empty('ما فيه مباراة مباشرة الآن', 'شوف جدول اليوم كامل.', '<button class="btn" data-act="live" data-v="">عرض الكل</button>') : empty('ما فيه مباريات بهذا اليوم', 'اختر يوم أو رياضة ثانية من فوق.')), my)) return;
  if (sl != null) $('.days').scrollLeft = sl;
};
V.mine = async my => {
  const T = Object.entries(S.fav.t), L = Object.entries(S.fav.l), M = Object.keys(S.fav.m);
  const top = bar('متابعتي', STD);
  if (!T.length && !L.length && !M.length) return put(top, empty('ما تتابع أحد للحين', 'تابع فرقك وبطولاتك، ونتائجها وتنبيهاتها تجيك هنا.', '<button class="btn" data-go="#/search">اختر فرقك</button>'), my);
  if (!V.mine.on) put(top, LOAD, my);
  const sp = [...new Set(['soccer', ...T.map(([k]) => k.split(':')[0]), ...Object.values(S.fav.m).map(x => x.sport)])];
  const all = (await Promise.all(sp.flatMap(s => [-1, 0, 1].map(d => matches(s, d).catch(() => []))))).flat();
  const mine = [...new Map(all.filter(m => isFav(m) || S.fav.l[m.lg.slug]).map(m => [m.id, m])).values()];
  const sec = (t, x) => x.length ? `<div class="lg"><span>${t}</span></div>${x.map(rowM).join('')}` : '';
  V.mine.on = true;
  put(top, (mine.length ? sec('مباشر الآن', mine.filter(m => m.state === 'in')) + sec('قادمة', mine.filter(m => m.state === 'pre')) + sec('انتهت', mine.filter(m => m.state === 'post').reverse()) : empty('ما فيه مباريات قريبة', 'فرقك ما تلعب أمس ولا اليوم ولا باكر.')) +
    (T.length ? `<div class="lg"><span>الفرق</span></div>` + T.map(([k, t]) => `<div class="row">${crest(t)}<button class="tb" style="flex:1" data-go="#/t/${esc(k.replace(':', '/'))}/${esc(t.lg || 'all')}">${esc(t.name)}</button><button class="ib on" data-act="favt" data-k="${esc(k)}" aria-label="إلغاء متابعة ${esc(t.name)}">${I.star}</button></div>`).join('') : '') +
    (L.length ? `<div class="lg"><span>البطولات</span></div>` + L.map(([k, n]) => `<div class="row"><button class="tb" style="flex:1" data-go="#/l/${esc(k)}">${esc(n)}</button><button class="ib on" data-act="favl" data-k="${esc(k)}" aria-label="إلغاء متابعة ${esc(n)}">${I.star}</button></div>`).join('') : ''), my);
};
V.leagues = async my => put(bar('البطولات', STD), LG.map(l => `<div class="row"><button class="tb" style="flex:1" data-go="#/l/${l.slug}">${l.name}</button><button class="ib ${S.fav.l[l.slug] ? 'on' : ''}" data-act="favl" data-k="${l.slug}" aria-pressed="${!!S.fav.l[l.slug]}" aria-label="متابعة ${l.name}">${I.star}</button></div>`).join(''), my);

const stat = (e, n) => arr(e.stats).find(s => s.name === n || s.type === n)?.displayValue ?? '';
function table(j, slug, hl = []) {
  const gs = arr(j?.children).length ? j.children : arr(j?.groups).length ? j.groups : j?.standings ? [j] : [];
  const out = gs.map(g => {
    const es = arr(g.standings?.entries); if (!es.length) return '';
    es.sort((a, b) => (+stat(a, 'rank') || 99) - (+stat(b, 'rank') || 99));
    return `<div class="sec">${gs.length > 1 ? `<h2>${esc(g.name || g.header || '')}</h2>` : ''}<table><thead><tr><th>#</th><th class="t">الفريق</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>+/-</th><th>نقاط</th></tr></thead><tbody>` + es.map((e, i) => {
      const t = typeof e.team === 'object' ? e.team : { id: e.id, displayName: e.team, logos: e.logo }, id = String(t.id);
      return `<tr class="${hl.includes(id) ? 'hl' : ''}"><td>${esc(stat(e, 'rank') || i + 1)}</td><td class="t"><button class="tb" data-go="#/t/soccer/${id}/${esc(slug)}"><span class="tm">${crest({ name: tn(t.displayName), logo: safeUrl(t.logos?.[0]?.href || t.logo) })}<span>${esc(tn(t.displayName))}</span></span></button></td><td>${esc(stat(e, 'gamesPlayed'))}</td><td>${esc(stat(e, 'wins'))}</td><td>${esc(stat(e, 'ties'))}</td><td>${esc(stat(e, 'losses'))}</td><td dir="ltr">${esc(stat(e, 'pointDifferential'))}</td><td><b>${esc(stat(e, 'points'))}</b></td></tr>`;
    }).join('') + '</tbody></table></div>';
  }).join('');
  return out || empty('ما فيه ترتيب', 'هذي البطولة بنظام الكؤوس أو ما بدأت.');
}
const newsHtml = j => arr(j?.articles).map(a => { const u = safeUrl(a.links?.web?.href); return u ? `<a class="news" href="${esc(u)}" target="_blank" rel="noopener"><span><b>${esc(a.headline)}</b><small>${a.published ? esc(dstr(a.published)) : ''}</small></span>${safeUrl(a.images?.[0]?.url) ? `<img src="${esc(a.images[0].url)}" alt="" loading="lazy">` : ''}</a>` : ''; }).join('') || empty('ما فيه أخبار', 'ارجع لها بعدين.');
V.l = async (my, slug) => {
  const L = lgBySlug[slug]; if (!L) return put(bar('بطولة', '', 1), empty('ما لقينا البطولة', ''), my);
  const top = bar(L.name, `<button class="ib ${S.fav.l[slug] ? 'on' : ''}" data-act="favl" data-k="${slug}" aria-label="متابعة">${I.star}</button>`, 1) + tabsBar('l', [['table', 'الترتيب'], ['fix', 'المباريات'], ['top', 'الهدافون'], ['news', 'الأخبار']]);
  const tab = S.sub.l || 'table'; put(top, LOAD, my);
  if (tab === 'table') return put(null, table(await get(`apis/v2/sports/soccer/${slug}/standings`, 120000), slug), my);
  if (tab === 'news') return put(null, newsHtml(await get(site('soccer', slug, 'news'), 300000)), my);
  if (tab === 'top') {
    const j = await get(site('soccer', slug, 'statistics'), 600000);
    return put(null, arr(j.stats).slice(0, 4).map(s => `<div class="sec"><h2>${/goal/i.test(s.name) && !/assist/i.test(s.name) ? 'الأهداف' : /assist/i.test(s.name) ? 'صناعة الأهداف' : esc(s.displayName || s.name)}</h2><table><tbody>${arr(s.leaders).slice(0, 20).map((x, i) => `<tr><td>${i + 1}</td><td class="t">${esc(x.athlete?.displayName)}<br><small>${esc(tn(x.athlete?.team?.displayName))}</small></td><td><b>${esc(Math.round(x.value))}</b></td></tr>`).join('')}</tbody></table></div>`).join('') || empty('ما فيه إحصائيات هدافين', 'المصدر ما يوفرها لهذي البطولة.'), my);
  }
  const days = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7], js = await Promise.all(days.map(d => get(site('soccer', slug, `scoreboard?dates=${etDay(dayDate(d))}`), 60000).catch(() => null)));
  if (js.every(x => !x)) throw 0;
  const ms = [...new Map(js.flatMap(j => arr(j?.events)).map(e => normEv(e, e.competitions[0], 'soccer', { key: slug, slug, name: L.name, ord: 0 })).filter(Boolean).map(m => [m.id, m])).values()].sort((a, b) => a.t < b.t ? -1 : 1);
  ms.forEach(m => known.set(m.id, m));
  let d0 = ''; put(null, ms.map(m => { const d = dstr(m.t), h = d !== d0 ? `<div class="lg"><span>${esc(d)}</span></div>` : ''; d0 = d; return h + rowM(m); }).join('') || empty('ما فيه مباريات قريبة', 'لا الأسبوع الجاي ولا آخر ثلاث أيام.'), my);
};
V.t = async (my, sport, id, lg) => {
  const k = sport + ':' + id, L = { key: lg, slug: lg, name: '', ord: 0 };
  put(bar('الفريق', '', 1), LOAD, my);
  const base = `teams/${id}/schedule`;
  const [a, b] = await Promise.all([get(site(sport, lg, base), 120000).catch(() => null), sport === 'soccer' ? get(site(sport, lg, base + '?fixture=true'), 120000).catch(() => null) : null]);
  if (!a && !b) throw 0;
  const evs = [...new Map([...arr(a?.events), ...arr(b?.events)].map(e => normEv({ ...e }, { ...e.competitions[0], status: e.competitions[0].status || e.status }, sport, L)).filter(Boolean).map(m => [m.id, m])).values()].sort((x, y) => x.t < y.t ? -1 : 1);
  evs.forEach(m => { if (!known.has(m.id)) known.set(m.id, m); });
  const f = evs[0], me = (a?.team || b?.team) ? { name: tn((a?.team || b.team).displayName), logo: safeUrl((a?.team || b.team).logo) } : f ? (f.home.id === id ? f.home : f.away) : { name: 'الفريق' };
  V.t.cur = { k, name: me.name, logo: me.logo, lg };
  const tab = S.sub.t || 'fix';
  put(bar(me.name, `<button class="ib ${S.fav.t[k] ? 'on' : ''}" data-act="favt" data-k="${esc(k)}" aria-label="متابعة">${I.star}</button>`, 1) + tabsBar('t', [['fix', 'المباريات'], ...(sport === 'soccer' ? [['table', 'الترتيب']] : []), ['squad', 'اللاعبون'], ['news', 'الأخبار']]), LOAD, my);
  if (tab === 'table') return put(null, table(await get(`apis/v2/sports/soccer/${lg}/standings`, 120000), lg, [id]), my);
  if (tab === 'news') return put(null, newsHtml(await get(site(sport, lg, `news?team=${id}`), 300000)), my);
  if (tab === 'squad') {
    const r = arr((await get(site(sport, lg, `teams/${id}/roster`), 600000)).athletes).flatMap(x => x.items ? x.items : [x]); V.t.sq = r;
    const POS = { Goalkeeper: 'حارس', Defender: 'مدافع', Midfielder: 'وسط', Forward: 'مهاجم' };
    return put(null, r.map((p, i) => `<details><summary class="row"><b style="width:30px">${esc(p.jersey || '')}</b><span class="ltr" style="text-align:right">${esc(p.displayName)}</span><small>${esc(POS[p.position?.name] || p.position?.name || '')}</small></summary><div class="note">${[p.age && `العمر ${p.age}`, p.citizenship && `الجنسية ${tn(p.citizenship)}`, ...arr(p.statistics?.splits?.categories).flatMap(c => arr(c.stats)).filter(s => ['appearances', 'totalGoals', 'goalAssists', 'yellowCards', 'redCards', 'saves'].includes(s.name)).map(s => `${{ appearances: 'مشاركات', totalGoals: 'أهداف', goalAssists: 'صناعة', yellowCards: 'صفراء', redCards: 'حمراء', saves: 'تصديات' }[s.name]} ${s.displayValue}`)].filter(Boolean).map(esc).join('، ') || 'ما فيه تفاصيل'}</div></details>`).join('') || empty('ما فيه قائمة لاعبين', ''), my);
  }
  const next = evs.filter(m => m.state !== 'post'), past = evs.filter(m => m.state === 'post').reverse();
  const rw = x => x.map(m => `<div class="note">${esc(dstr(m.t))}</div>${rowM(m)}`).join('');
  put(null, (next.length ? `<div class="lg"><span>الجارية والقادمة</span></div>${rw(next.slice(0, 12))}` : '') + (past.length ? `<div class="lg"><span>النتائج</span></div>${rw(past.slice(0, 20))}` : '') || empty('ما فيه مباريات', ''), my);
};

/* ---------- المباراة ---------- */
const STN = { possessionPct: 'الاستحواذ %', expectedGoals: 'الأهداف المتوقعة xG', totalShots: 'التسديدات', shotsOnTarget: 'على المرمى', blockedShots: 'تسديدات محجوبة', wonCorners: 'الركنيات', foulsCommitted: 'الأخطاء', offsides: 'التسلل', yellowCards: 'صفراء', redCards: 'حمراء', saves: 'التصديات', totalPasses: 'التمريرات', accuratePasses: 'تمريرات صحيحة', passPct: 'دقة التمرير', totalCrosses: 'العرضيات', totalLongBalls: 'كرات طويلة', totalTackles: 'التدخلات', effectiveTackles: 'تدخلات ناجحة', interceptions: 'الاعتراضات', totalClearance: 'التشتيت', penaltyKickShots: 'ركلات الجزاء', bigChancesCreated: 'فرص محققة' };
function evKind(e) { const t = ((e.type?.type || '') + ' ' + (e.type?.text || '')).toLowerCase();
  if (/own.?goal/.test(t) || e.ownGoal) return ['goal', 'هدف عكسي']; if (/miss|saved/.test(t) && /penalt/.test(t)) return ['miss', 'ركلة جزاء ضائعة']; if (/penalt/.test(t) && (e.scoringPlay || /scored/.test(t))) return ['goal', 'هدف من ركلة جزاء'];
  if (/goal/.test(t) && !/disallow|no goal|kick/.test(t) || e.scoringPlay) return ['goal', /header/.test(t) ? 'هدف بالرأس' : /free/.test(t) ? 'هدف من ركلة حرة' : 'هدف']; if (/red/.test(t)) return ['red', 'بطاقة حمراء']; if (/yellow/.test(t)) return ['yellow', 'بطاقة صفراء']; if (/subst/.test(t)) return ['sub', 'تبديل']; if (/var/.test(t)) return ['var', 'مراجعة الفيديو'];
  if (/halftime/.test(t)) return ['mark', 'نهاية الشوط الأول']; if (/start.*2nd|2nd.*start/.test(t)) return ['mark', 'بداية الشوط الثاني']; if (/kickoff/.test(t)) return ['mark', 'بداية المباراة']; if (/end|full/.test(t)) return ['mark', 'نهاية المباراة']; return null; }
const EI = { goal: '<svg class="ic" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 6l4 3-1.5 4.5h-5L6 9z" fill="currentColor"/></svg>', yellow: '<i class="ic y"></i>', red: '<i class="ic r"></i>', sub: '<span class="ic">⇅</span>', miss: '<span class="ic">✕</span>', var: '<span class="ic">▭</span>', mark: '<span class="ic">–</span>' };
function timeline(j, m) {
  const src = arr(j.keyEvents).length ? j.keyEvents : m.details; let h = 0, a = 0;
  const rows = src.map(e => { const k = evKind(e); if (!k) return ''; const home = String(e.team?.id) === m.home.id;
    if (k[0] === 'goal' && !e.shootout) home ? h++ : a++;
    const ps = arr(e.participants).map(p => p.athlete?.displayName).concat(arr(e.athletesInvolved).map(p => p.displayName)).filter(Boolean);
    const team = e.team ? (home ? m.home.name : m.away.name) : '';
    const sub = k[0] === 'sub' ? (ps[1] ? `دخل ${ps[0]}، خرج ${ps[1]}` : ps[0]) : ps[0];
    return `<li><span class="mn"><bdi dir="ltr">${esc(e.clock?.displayValue || '')}</bdi></span>${EI[k[0]]}<span>${esc(sub || k[1])}<small>${esc([sub ? k[1] : '', team, k[0] === 'goal' && ps[1] ? 'صناعة ' + ps[1] : ''].filter(Boolean).join('، '))}</small></span>${k[0] === 'goal' && !e.shootout ? `<span class="run">${a} - ${h}</span>` : '<span></span>'}</li>`; }).filter(Boolean);
  return rows.length ? `<ul class="tl">${rows.reverse().join('')}</ul>` : '';
}
const key = m => `<div class="key"><span><i></i>${esc(m.home.name)}</span><span><i class="a"></i>${esc(m.away.name)}</span></div>`;
function statsHtml(j, m) {
  const ts = arr(j.boxscore?.teams), g = id => arr(ts.find(t => String(t.team?.id) === id)?.statistics), H = g(m.home.id), A = g(m.away.id);
  const out = H.map(s => { const o = A.find(x => x.name === s.name), nm = m.sport === 'soccer' ? STN[s.name] : (s.label || s.displayName || s.name); if (!o || !nm) return ''; let x = parseFloat(s.displayValue) || 0, y = parseFloat(o.displayValue) || 0; const sum = x + y; const f = v => s.name === 'passPct' && v <= 1 ? Math.round(v * 100) + '%' : v; return `<div class="stat"><div><b>${esc(f(s.displayValue))}</b><span>${esc(nm)}</span><b>${esc(f(o.displayValue))}</b></div><div class="track"><i style="flex:${sum ? x : 1}"></i><i style="flex:${sum ? y : 1}"></i></div></div>`; }).join('');
  return out ? key(m) + out : '';
}
const plays = (j, m) => arr(j.commentary).map(c => ({ text: c.text, min: c.time?.displayValue || c.play?.clock?.displayValue || '', p: c.play, home: c.play?.team && (String(c.play.team.id || '') === m.home.id || c.play.team.displayName === m.home.raw), type: (c.play?.type?.text || '').toLowerCase() }));
const PITCH = '<g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".5"><rect x="2" y="2" width="96" height="60"/><path d="M50 2v60"/><circle cx="50" cy="32" r="8"/><rect x="2" y="16" width="14" height="32"/><rect x="84" y="16" width="14" height="32"/></g>';
function tracker(j, m) {
  const ps = plays(j, m).filter(x => x.p?.team); if (!ps.length) return '';
  const W = { shot: 3, goal: 4, corner: 2, attempt: 3, offside: 1, 'free kick': 1 }, B = [];
  for (const x of ps) { const mn = parseInt(x.min) || 0, i = Math.min(17, Math.floor(mn / 5)); let w = 0; for (const k in W) if (x.type.includes(k)) w = Math.max(w, W[k]); B[i] = B[i] || [0, 0]; B[i][x.home ? 0 : 1] += w; }
  const mx = Math.max(1, ...B.filter(Boolean).flat());
  const bars = `<svg viewBox="0 0 180 64" width="100%" role="img" aria-label="ضغط الفريقين كل خمس دقائق"><path d="M0 32h180" stroke="var(--line)"/>${B.map((b, i) => b ? `<rect x="${i * 10 + 1}" width="8" y="${32 - b[0] / mx * 28}" height="${b[0] / mx * 28}" fill="var(--gold)"/><rect x="${i * 10 + 1}" width="8" y="33" height="${b[1] / mx * 28}" fill="var(--away)"/>` : '').join('')}</svg>`;
  const co = x => Number.isFinite(+x.p.fieldPositionX) && (+x.p.fieldPositionX || +x.p.fieldPositionY);
  const pos = x => { let X = +x.p.fieldPositionX, Y = +x.p.fieldPositionY; if (X > 1 || Y > 1) { X /= 100; Y /= 100; } if (!x.home) { X = 1 - X; Y = 1 - Y; } return [2 + X * 96, 2 + Y * 60]; };
  const shots = ps.filter(x => /shot|goal|attempt|header/.test(x.type) && !/goal kick/.test(x.type) && co(x)), lastP = m.state === 'in' && [...ps].sort((a, b) => (parseInt(b.min) || 0) - (parseInt(a.min) || 0)).find(co);
  const map = shots.length || lastP ? `<div class="sec"><h2>خريطة التسديدات</h2>${key(m)}<svg class="pitch" viewBox="0 0 100 64" role="img" aria-label="مواقع التسديدات">${PITCH}${shots.map(x => { const [X, Y] = pos(x); return `<circle cx="${X}" cy="${Y}" r="${/goal/.test(x.type) ? 2.2 : 1.3}" fill="${x.home ? '#d8ae4c' : '#8fb3d9'}" stroke="#fff" stroke-width="${/goal/.test(x.type) ? .7 : 0}"/>`; }).join('')}${lastP ? `<circle cx="${pos(lastP)[0]}" cy="${pos(lastP)[1]}" r="1.4" fill="#fff"/>` : ''}</svg></div>` : '';
  return `<div class="sec"><h2>ضغط المباراة</h2>${key(m)}<div dir="ltr">${bars}</div></div>` + map;
}
function lineups(j, m) {
  const rs = arr(j.rosters).filter(r => arr(r.roster).some(p => p.starter)); if (!rs.length) return '';
  const rank = a => /^G/.test(a) ? 0 : /^(CD|CB|RB|LB|D|SW|WB|RWB|LWB)/.test(a) && a !== 'DM' ? 1 : /^DM/.test(a) ? 2 : /^(CM|M|RM|LM)/.test(a) ? 3 : /^AM/.test(a) ? 4 : 5;
  const lat = a => /^L|-L/.test(a) ? (/^L/.test(a) ? 0 : 1) : /^R|-R/.test(a) ? (/^R/.test(a) ? 4 : 3) : 2;
  const dots = (r, home) => { const st = r.roster.filter(p => p.starter).map(p => ({ p, a: p.position?.abbreviation || '' })).sort((x, y) => rank(x.a) - rank(y.a)); const f = String(r.formation || '').split('-').map(Number).filter(Boolean), sum = f.reduce((a, b) => a + b, 0), L = [1, ...(sum === st.length - 1 ? f : [4, 4, 2])]; let i = 0;
    return L.map((n, li) => { const ln = st.slice(i, i + n).sort((x, y) => lat(x.a) - lat(y.a)); i += n; return ln.map((x, q) => { let X = (q + 1) / (ln.length + 1) * 100, Y = 7 + li * (56 / (L.length - 1 || 1)); if (home) X = 100 - X; else Y = 140 - Y; const nm = (x.p.athlete?.displayName || '').split(' ').pop(); return `<circle cx="${X}" cy="${Y}" r="4.3" fill="${home ? '#d8ae4c' : '#8fb3d9'}"/><text x="${X}" y="${Y + 1.4}" font-size="4" font-weight="700" text-anchor="middle" style="fill:#1d2024">${esc(x.p.jersey || '')}</text><text x="${X}" y="${Y + 8}" font-size="3.3" text-anchor="middle">${esc(nm.slice(0, 13))}</text>`; }).join(''); }).join(''); };
  const H = rs.find(r => r.homeAway === 'home') || rs[0], A = rs.find(r => r !== H);
  const list = r => `<div class="sec"><h2>بدلاء ${esc(tn(r.team?.displayName))}</h2>${r.roster.filter(p => !p.starter).map(p => `<div class="row" style="padding-inline:0"><b style="width:28px">${esc(p.jersey || '')}</b><span>${esc(p.athlete?.displayName)}</span>${p.subbedIn ? '<small style="color:var(--green)">دخل</small>' : ''}</div>`).join('')}</div>`;
  return `<div class="sec">${key(m)}<p style="margin-bottom:10px">${rs.map(r => `${esc(tn(r.team?.displayName))} <bdi>${esc(r.formation || '')}</bdi>`).join('، ')}</p><svg class="pitch" viewBox="0 0 100 142" role="img" aria-label="التشكيلة الأساسية"><g fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".5"><rect x="2" y="2" width="96" height="138"/><path d="M2 71h96"/><circle cx="50" cy="71" r="10"/><rect x="25" y="2" width="50" height="16"/><rect x="25" y="124" width="50" height="16"/></g>${dots(H, true)}${A ? dots(A, false) : ''}</svg></div>` + rs.map(list).join('');
}
const formHtml = s => String(s || '').split('').slice(-5).map(c => `<i class="${c}">${{ W: 'ف', D: 'ت', L: 'خ' }[c] || c}</i>`).join('');
function h2h(j, m) {
  const f = arr(j.lastFiveGames).map(x => { const evs = arr(x.events); return `<div class="sec"><h2>آخر مباريات ${esc(tn(x.team?.displayName))}</h2><div class="form">${formHtml(evs.map(e => e.gameResult || '').join(''))}</div>${evs.map(e => `<div class="row" style="padding-inline:0"><span>${esc(tn(e.opponent?.displayName))}<small>${e.gameDate ? esc(dstr(e.gameDate)) : ''}</small></span><b dir="ltr">${esc(e.score || '')}</b></div>`).join('')}</div>`; }).join('');
  const past = arr(j.headToHeadGames).flatMap(x => arr(x.events)).concat(arr(j.seasonseries).flatMap(x => arr(x.events)));
  const uniq = [...new Map(past.map(e => [String(e.id), e])).values()].filter(e => String(e.id) !== m.id).slice(0, 8);
  const hh = uniq.map(e => { const cs = arr(e.competitors); let l; if (cs.length > 1) { const H = cs.find(c => c.homeAway === 'home') || cs[0], A = cs.find(c => c !== H); l = [tn(H.team?.displayName), scoreOf(H.score), scoreOf(A.score), tn(A.team?.displayName)]; } else l = [String(e.homeTeamId) === m.home.id ? m.home.name : m.away.name, e.homeTeamScore, e.awayTeamScore, String(e.awayTeamId) === m.home.id ? m.home.name : m.away.name]; return `<div class="row" style="padding-inline:0"><span>${esc(l[0])} ضد ${esc(l[3])}<small>${e.date || e.gameDate ? esc(new Date(e.date || e.gameDate).toLocaleDateString('ar-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' })) : ''}</small></span><b dir="ltr">${esc(l[2] ?? '')} - ${esc(l[1] ?? '')}</b></div>`; }).join('');
  return (hh ? `<div class="sec"><h2>المواجهات السابقة</h2>${hh}</div>` : '') + f;
}
V.m = async (my, sport, lg, id) => {
  let m = known.get(id); const first = V.m.id !== id; V.m.id = id;
  if (first) put(bar('المباراة', '', 1), LOAD, my);
  let j = {};
  if (sport !== 'tennis') { try { j = await get(site(sport, lg, `summary?event=${id}`), 14000); } catch { if (sport === 'soccer' && lg !== 'all') j = await get(site(sport, 'all', `summary?event=${id}`), 14000).catch(() => ({})); } }
  const hc = j.header?.competitions?.[0];
  if (hc) { const L = m?.lg || { key: lg, slug: lg === 'all' ? '' : lg, name: lgBySlug[lg]?.name || j.header?.league?.name || '', ord: 0 }; const n = normEv({ id, date: hc.date }, hc, sport, L); if (n) { if (m) { n.home.red = n.home.red || m.home.red; n.away.red = n.away.red || m.away.red; if (!n.details.length) n.details = m.details; n.venue = n.venue || m.venue; } m = n; known.set(id, m); } }
  if (!m) throw 0; V.m.cur = m;
  const tabs = [['sum', 'الأحداث'], ...(sport === 'soccer' ? [['line', 'التشكيلة']] : []), ['stats', 'الإحصائيات'], ['h2h', 'المواجهات'], ...(sport === 'soccer' ? [['table', 'الترتيب'], ['text', 'التعليق']] : []), ['media', 'فيديو وأخبار']];
  const tab = tabs.some(t => t[0] === S.sub.m) ? S.sub.m : 'sum', on = !!S.fav.m[id];
  const tm = s => sport === 'tennis' ? `<div class="nm">${crest(s)}${esc(s.name)}</div>` : `<button class="nm" data-go="#/t/${sport}/${esc(s.id)}/${esc(lg)}">${crest(s)}${esc(s.name)}</button>`;
  const top = bar(m.lg.name || 'المباراة', `<button class="ib" data-act="board" aria-label="شاشة النتيجة">${I.full}</button><button class="ib" data-act="share" aria-label="مشاركة">${I.share}</button><button class="ib ${on ? 'on' : ''}" data-act="favm" data-id="${esc(id)}" aria-pressed="${on}" aria-label="متابعة المباراة">${I.star}</button>`, 1);
  const hero = `<div class="hero ${m.state === 'pre' ? 'pre' : ''}">${tm(m.home)}<div><div class="big">${plate(m, 'home')}${plate(m, 'away')}</div><div class="st ${m.state === 'in' ? 'live' : ''}">${esc(status(m))}</div>${m.state === 'pre' ? `<small>${esc(dstr(m.t))}</small>` : ''}${m.home.pens != null ? `<small>ترجيح <bdi>${esc(m.away.pens)} - ${esc(m.home.pens)}</bdi></small>` : ''}</div>${tm(m.away)}</div>`;
  let b = '';
  if (tab === 'sum') {
    const off = arr(j.gameInfo?.officials).map(o => o.displayName || o.fullName).filter(Boolean), sc = m.home.sets.length && sport !== 'soccer' ? `<div class="sec"><h2>${sport === 'tennis' ? 'المجموعات' : 'الفترات'}</h2><table><tbody>${[m.home, m.away].map(s => `<tr><td class="t" style="color:var(--ink)">${esc(s.name)}</td>${s.sets.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const tl = sport === 'soccer' ? timeline(j, m) : arr(j.scoringPlays).slice(-15).reverse().map(p => `<div class="row ltr" style="padding-inline:0"><span>${esc(p.text)}</span><b>${esc(p.awayScore)}-${esc(p.homeScore)}</b></div>`).join('');
    b = sc + (tl ? `<div class="sec">${tl}</div>` : sc ? '' : empty(m.state === 'pre' ? 'المباراة ما بدأت' : 'ما فيه أحداث مسجلة', m.state === 'pre' ? 'فعّل النجمة فوق ويجيك تنبيه مع صافرة البداية.' : 'المصدر ما وفّر أحداث هذي المباراة.')) + tracker(j, m) +
      (m.venue || off.length || j.gameInfo?.venue ? `<div class="sec"><h2>معلومات المباراة</h2><div class="row" style="padding-inline:0"><span>الملعب</span><small>${esc(m.venue || j.gameInfo?.venue?.fullName || 'غير متوفر')}</small></div>${off.length ? `<div class="row" style="padding-inline:0"><span>${off.length > 1 ? 'طاقم التحكيم' : 'الحكم'}</span><small>${esc(off.slice(0, 4).join('، '))}</small></div>` : ''}${j.gameInfo?.attendance ? `<div class="row" style="padding-inline:0"><span>الحضور</span><small>${esc(Number(j.gameInfo.attendance).toLocaleString('en'))}</small></div>` : ''}</div>` : '');
  } else if (tab === 'line') b = lineups(j, m) || empty('التشكيلة ما نزلت', 'تنزل عادة قبل المباراة بساعة، ويجيك تنبيه إذا تتابعها.');
  else if (tab === 'stats') { b = m.state !== 'pre' && statsHtml(j, m); b = b ? `<div class="sec">${b}</div>` : empty('ما فيه إحصائيات للحين', 'تظهر مع بداية المباراة إذا وفّرها المصدر.'); }
  else if (tab === 'h2h') b = h2h(j, m) || empty('ما فيه مواجهات سابقة', '');
  else if (tab === 'table') b = m.lg.slug ? table(await get(`apis/v2/sports/soccer/${m.lg.slug}/standings`, 60000).catch(() => null), m.lg.slug, [m.home.id, m.away.id]) : empty('ما فيه ترتيب', 'المصدر ما يوفره لهذي البطولة.');
  else if (tab === 'text') { const p = plays(j, m).filter(x => x.text); b = p.length ? `<div class="sec ltr">${p.slice(0, 90).map(x => `<div class="row" style="padding-inline:0"><b style="width:46px">${esc(x.min)}</b><span>${esc(x.text)}</span></div>`).join('')}</div>` : empty('ما فيه تعليق نصي', 'يظهر أثناء المباراة، وبالإنجليزي من المصدر.'); }
  else { const v = arr(j.videos).map(x => { const u = safeUrl(x.links?.web?.href); return u ? `<a class="news" href="${esc(u)}" target="_blank" rel="noopener"><span><b>${esc(x.headline)}</b><small>فيديو</small></span>${safeUrl(x.thumbnail) ? `<img src="${esc(x.thumbnail)}" alt="" loading="lazy">` : ''}</a>` : ''; }).join(''); b = v + (arr(j.news?.articles).length ? newsHtml(j.news) : '') || empty('ما فيه فيديو أو أخبار', 'تنزل عادة بعد نهاية المباراة.'); }
  const sl = first ? null : $('.sub')?.scrollLeft;
  if (put(top, hero + tabsBar('m', tabs).replace(/class="(on)?"( data-act="sub" data-k="m" data-v="(\w+)")/g, (_, o, r, v) => `class="${v === tab ? 'on' : ''}"${r}`) + b, my) && sl != null) $('.sub').scrollLeft = sl;
};
V.news = async my => {
  const L = [['uefa.champions', 'أبطال أوروبا'], ['ksa.1', 'السعودي'], ['esp.1', 'الإسباني'], ['eng.1', 'الإنجليزي'], ['ita.1', 'الإيطالي'], ['ger.1', 'الألماني'], ['transfers', 'الانتقالات']], s = S.sub.news || L[0][0];
  put(bar('الأخبار', STD) + tabsBar('news', L), LOAD, my);
  if (s !== 'transfers') return put(null, newsHtml(await get(site('soccer', s, 'news?limit=30'), 300000)), my);
  const js = await Promise.all(['eng.1', 'esp.1', 'ita.1', 'ksa.1'].map(x => get(site('soccer', x, 'news?limit=50'), 300000).catch(() => null)));
  const as = [...new Map(js.flatMap(j => arr(j?.articles)).filter(a => /transfer|sign(s|ed|ing)|loan|deal|bid|move/i.test((a.headline || '') + (a.description || ''))).map(a => [a.headline, a])).values()].sort((a, b) => a.published < b.published ? 1 : -1);
  put(null, newsHtml({ articles: as }), my);
};
V.search = async my => {
  const shown = my2 => { const q = norm(S.q); const ls = LG.filter(l => !q || norm(l.name).includes(q) || l.slug.includes(q)); const T = [...new Map([...known.values()].flatMap(m => [m.home, m.away].map(s => [m.sport + ':' + s.id, { ...s, k: m.sport + ':' + s.id, sport: m.sport, lg: m.lg.slug || 'all' }]))).values(), ...(V.search.all || [])].filter(t => t.sport !== 'tennis' && q && (norm(t.name).includes(q) || norm(t.raw).includes(q)));
    const u = [...new Map(T.map(t => [t.k, t])).values()].slice(0, 40); V.search.t = u;
    return (u.length ? `<div class="lg"><span>الفرق</span></div>` + u.map(t => `<div class="row">${crest(t)}<button class="tb" style="flex:1" data-go="#/t/${esc(t.k.replace(':', '/'))}/${esc(t.lg)}">${esc(t.name)}<small>${esc(lgBySlug[t.lg]?.name || '')}</small></button><button class="ib ${S.fav.t[t.k] ? 'on' : ''}" data-act="favt" data-k="${esc(t.k)}" aria-label="متابعة ${esc(t.name)}">${I.star}</button></div>`).join('') : '') +
      (ls.length ? `<div class="lg"><span>البطولات</span></div>` + ls.map(l => `<div class="row"><button class="tb" style="flex:1" data-go="#/l/${l.slug}">${l.name}</button><button class="ib ${S.fav.l[l.slug] ? 'on' : ''}" data-act="favl" data-k="${l.slug}" aria-label="متابعة ${l.name}">${I.star}</button></div>`).join('') : '') || empty('ما لقينا شي', 'جرب اسم الفريق بالإنجليزي.'); };
  V.search.shown = shown;
  if (!put(bar('بحث', '', 1) + `<div style="padding:0 16px 12px"><input class="fld" id="q" type="search" placeholder="فريق أو بطولة" aria-label="بحث" value="${esc(S.q)}"></div>`, shown(), my)) return;
  $('#q').focus();
  if (!V.search.all) { V.search.all = []; await Promise.all(['ksa.1', 'esp.1', 'eng.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.champions', 'afc.champions'].map(async s => { const j = await get(site('soccer', s, 'teams'), 3600000).catch(() => null); for (const { team: t } of arr(j?.sports?.[0]?.leagues?.[0]?.teams)) V.search.all.push({ id: String(t.id), k: 'soccer:' + t.id, sport: 'soccer', lg: s, name: tn(t.displayName), raw: t.displayName, logo: safeUrl(t.logos?.[0]?.href) }); })); put(null, shown(), my); }
};

/* ---------- التوقعات ---------- */
const outcome = (h, a) => Math.sign(h - a);
const pointsFor = p => p.fh == null ? null : p.h === p.fh && p.a === p.fa ? 5 : p.h - p.a === p.fh - p.fa ? 3 : outcome(p.h, p.a) === outcome(p.fh, p.fa) ? 2 : 0;
async function api(name, body) { if (DEMO) throw new Error('المجموعات تشتغل بعد نشر التطبيق.'); const r = await fetch('/api/' + name, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null); if (!r) throw new Error('ما فيه اتصال.'); const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error || 'الخدمة غير متاحة.'); return j; }
async function settle() {
  const open = Object.entries(S.preds).filter(([, p]) => p.fh == null && +new Date(p.t) < Date.now()), offs = [...new Set(open.map(([, p]) => { const d = new Date(p.t); d.setHours(0, 0, 0, 0); return Math.round((d - dayDate(0)) / 864e5); }))].slice(0, 6);
  for (const o of offs) for (const m of await matches('soccer', o).catch(() => [])) { const p = S.preds[m.id]; if (p && m.state === 'post' && p.fh == null && m.home.score != null) { p.fh = +m.home.score; p.fa = +m.away.score; } }
  save('preds', S.preds);
}
V.game = async my => {
  const tab = S.sub.game || 'play', top = bar('التوقعات', STD) + tabsBar('game', [['play', 'توقّع'], ['mine', 'توقعاتي'], ['groups', 'المجموعات']]);
  if (!V.game.on) put(top, LOAD, my);
  await settle(); V.game.on = true;
  const ps = Object.entries(S.preds), done = ps.map(([, p]) => pointsFor(p)).filter(x => x != null);
  const sum = `<div class="pts"><div><b>${done.reduce((a, b) => a + b, 0)}</b><span>نقاطك</span></div><div><b>${done.filter(x => x === 5).length}</b><span>نتيجة بالضبط</span></div><div><b>${ps.length}</b><span>توقعاتك</span></div></div>`;
  if (tab === 'mine') return put(top, sum + (ps.sort((a, b) => a[1].t < b[1].t ? 1 : -1).map(([id, p]) => `<button class="row" data-go="#/m/soccer/${esc(p.lg || 'all')}/${esc(id)}"><span>${esc(p.hn)} <bdi dir="ltr">${p.a} - ${p.h}</bdi> ${esc(p.an)}<small>${esc(dstr(p.t))}${p.fh != null ? `، النهائية ${esc(p.hn)} ${p.fh} و${esc(p.an)} ${p.fa}` : ''}</small></span><b>${pointsFor(p) == null ? 'بالانتظار' : '+' + pointsFor(p)}</b></button>`).join('') || empty('ما توقعت شي للحين', '', '<button class="btn" data-act="sub" data-k="game" data-v="play">ابدأ التوقع</button>')), my);
  if (tab === 'groups') {
    const gs = await Promise.all(S.groups.map(c => api('game', { a: 'board', uid: S.uid, code: c }).catch(e => ({ code: c, err: e.message }))));
    return put(top, `<div class="sec"><h2>اسمك بالمجموعات</h2><input class="fld" id="nm" maxlength="24" value="${esc(S.name)}" placeholder="اسمك"><div class="act"><button class="btn" data-act="gnew">سوِّ مجموعة</button></div></div><div class="sec"><h2>انضم برمز</h2><input class="fld ltr" id="code" maxlength="6" placeholder="ABC123" autocapitalize="characters"><div class="act"><button class="btn o" data-act="gjoin">انضمام</button></div></div>` + gs.map(g => `<div class="sec"><h2>مجموعة <bdi>${esc(g.code)}</bdi></h2>${g.err ? `<p>${esc(g.err)}</p>` : `<table><tbody>${arr(g.rows).map((r, i) => `<tr class="${r.me ? 'hl' : ''}"><td>${i + 1}</td><td class="t">${esc(r.name)}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`}<div class="act"><button class="btn o" data-act="gshare" data-v="${esc(g.code)}">أرسل الرمز</button></div></div>`).join(''), my);
  }
  const ms = (await Promise.all([0, 1, 2].map(d => matches('soccer', d).catch(() => [])))).flat().filter(m => m.state === 'pre' && +new Date(m.t) > Date.now()).sort((a, b) => (isFav(a) ? -999 : a.lg.ord) - (isFav(b) ? -999 : b.lg.ord) || (a.t < b.t ? -1 : 1)).slice(0, 25);
  put(top, `<div class="note">النتيجة بالضبط 5 نقاط، فارق الأهداف 3، الفائز فقط 2. يقفل التوقع مع بداية المباراة.</div>` + (ms.map(m => { const p = S.preds[m.id]; const st = (w, n) => `<span>${esc(m[w].name)}</span><span class="stp"><button data-act="g" data-id="${m.id}" data-w="${w}" data-v="-1" aria-label="نقص ${esc(n)}">−</button><span class="pl">${p ? p[w === 'home' ? 'h' : 'a'] : '-'}</span><button data-act="g" data-id="${m.id}" data-w="${w}" data-v="1" aria-label="زد ${esc(n)}">+</button></span>`; return `<div class="guess"><small>${esc(m.lg.name)}، ${esc(dstr(m.t))} ${esc(time(m.t))}</small><div class="g">${st('home', m.home.name)}${st('away', m.away.name)}</div></div>`; }).join('') || empty('ما فيه مباريات للتوقع', 'ارجع باكر.')), my);
};

/* ---------- الإعدادات والتنبيهات ---------- */
V.settings = async my => {
  const sw = (k, n, d = '') => `<label class="row"><span>${n}${d ? `<small>${d}</small>` : ''}</span><input class="sw" type="checkbox" data-set="${k}" ${S.set[k] ? 'checked' : ''}></label>`;
  const ios = /iP(hone|ad)/.test(navigator.userAgent), inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  put(bar('الإعدادات', '', 1), (!inst ? `<div class="sec"><h2>تثبيت التطبيق</h2>${V.settings.ip ? '<button class="btn" data-act="install">ثبّت على الشاشة الرئيسية</button>' : `<p>${ios ? 'من زر المشاركة بسفاري اختر «إضافة إلى الشاشة الرئيسية». التنبيهات على الآيفون تحتاج التثبيت.' : 'من قائمة المتصفح اختر «تثبيت التطبيق».'}</p>`}</div>` : '') +
    `<div class="lg"><span>التنبيهات</span></div>` + sw('on', 'تنبيهات المباريات اللي أتابعها', 'تشمل فرقك وبطولاتك والمباريات اللي عليها نجمة') + sw('goal', 'الأهداف') + sw('red', 'البطاقات الحمراء') + sw('lineup', 'نزول التشكيلة') + sw('start', 'بداية المباراة') + sw('half', 'نهاية الشوط الأول') + sw('end', 'النتيجة النهائية') + sw('sound', 'صوت الصافرة والتطبيق مفتوح') +
    `<div class="lg"><span>المظهر</span></div><div class="filters">${[['dark', 'فحمي'], ['light', 'عاجي'], ['auto', 'حسب الجهاز']].map(([k, n]) => `<button class="chip ${S.set.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}">${n}</button>`).join('')}</div><div class="sec"><p style="color:var(--dim)">صافرة تطبيق مستقل. البيانات من واجهة ESPN العامة، وقد تتأخر أو تنقص حسب البطولة.</p></div>`, my);
};
const theme = () => { const t = S.set.theme === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : S.set.theme; document.documentElement.dataset.theme = t; const c = document.querySelector('meta[name=theme-color]'); if (c) c.content = t === 'light' ? '#f6f2e8' : '#25272c'; };
let ac; function whistle() { if (!S.set.sound) return; try { ac = ac || new AudioContext(); const t = ac.currentTime; for (const [s, d] of [[0, .12], [.17, .4]]) { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 2350; l.frequency.value = 38; lg.gain.value = 130; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t + s); g.gain.linearRampToValueAtTime(.12, t + s + .02); g.gain.linearRampToValueAtTime(0, t + s + d); o.connect(g).connect(ac.destination); o.start(t + s); l.start(t + s); o.stop(t + s + d); l.stop(t + s + d); } } catch {} }
let pushed = load('pushed', false);
async function syncPush() {
  if (DEMO || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
  try {
    const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
    if (!S.set.on) { if (sub) { await api('push', { a: 'off', endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } pushed = false; save('pushed', false); return; }
    if (Notification.permission !== 'granted') return;
    if (!sub) { const { key: k } = await api('push', { a: 'key' }); const b = atob(k.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - k.length % 4) % 4)); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(b, c => c.charCodeAt(0)) }); }
    const { goal, red, start, half, end, lineup } = S.set;
    await api('push', { a: 'on', sub: sub.toJSON(), types: { goal, red, start, half, end, lineup }, teams: Object.keys(S.fav.t).filter(k => k.startsWith('soccer:')).map(k => k.slice(7)), leagues: Object.keys(S.fav.l).map(k => ({ slug: k, re: lgBySlug[k]?.re.source || '' })).filter(x => x.re).map(x => x.slug), matches: Object.keys(S.fav.m) });
    pushed = true; save('pushed', true);
  } catch (e) { pushed = false; save('pushed', false); }
}
let syncT; const syncSoon = () => { clearTimeout(syncT); syncT = setTimeout(syncPush, 1200); };
const prev = new Map();
function notify(title, body, m, kind) { toast(`${title}: ${body}`); whistle(); if (S.set.on && !pushed && document.hidden && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(r => r.showNotification(title, { body, tag: m.id + kind, icon: 'icons/192.png', dir: 'rtl', lang: 'ar', data: { url: './' + hrefM(m) } })).catch(() => {}); }
function diff(ms) {
  for (const m of ms) {
    const n = { s: m.state, h: +m.home.score || 0, a: +m.away.score || 0, r: (m.home.red || 0) + (m.away.red || 0), ht: /HALFTIME/.test(m.tname) }, o = prev.get(m.id); prev.set(m.id, n);
    if (!o || !(isFav(m) || S.fav.l[m.lg.slug])) continue;
    const line = `${m.home.name} ${n.h}، ${m.away.name} ${n.a}`;
    if (o.s === 'pre' && n.s === 'in' && S.set.start) notify('بدأت المباراة', `${m.home.name} ضد ${m.away.name}`, m, 'start');
    if (m.sport === 'soccer' && n.h + n.a > o.h + o.a && S.set.goal) notify(`هدف ${n.h > o.h ? m.home.name : m.away.name}`, line, m, 'goal' + n.h + n.a);
    if (n.r > o.r && S.set.red) notify('بطاقة حمراء', line, m, 'red' + n.r);
    if (!o.ht && n.ht && S.set.half) notify('نهاية الشوط الأول', line, m, 'half');
    if (o.s === 'in' && n.s === 'post' && S.set.end) notify('انتهت المباراة', line, m, 'end');
  }
}

/* ---------- لوحة النتيجة بملء الشاشة ---------- */
let wake;
function boardDraw() { const b = $('.board'), m = V.m.cur; if (b && m) b.innerHTML = `<div class="nms"><span>${esc(m.home.name)}</span><span>${esc(m.away.name)}</span></div><div class="big">${plate(m, 'home')}${plate(m, 'away')}</div><div class="live" style="font-size:22px">${esc(status(m))}</div><button class="btn o" data-act="unboard">إغلاق</button>`; }

/* ---------- التنقل والأحداث ---------- */
const TABS = [['', 'المباريات', I.ball], ['mine', 'متابعتي', I.star], ['leagues', 'البطولات', I.cup], ['game', 'التوقعات', I.game], ['news', 'الأخبار', I.news]];
async function render(refresh) {
  const my = ++tick; route = decodeURI(location.hash.replace(/^#\/?/, '')).split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  const r = route[0] || 'home';
  if (!refresh) { V.home.same = V.mine.on = V.game.on = null; V.m.id = null; if (!['m'].includes(r)) $('.board')?.remove(); }
  $('#tabs').innerHTML = TABS.map(([k, n, i]) => `<button class="${(k || 'home') === r ? 'on' : ''}" ${(k || 'home') === r ? 'aria-current="page"' : ''} data-go="#/${k}">${i}${n}</button>`).join('');
  try { await (V[r] || V.home)(my, ...route.slice(1)); if (r === 'm') boardDraw(); } catch (e) { if (!refresh) put(null, FAIL, my); }
}
const saveFav = () => { save('fav', S.fav); syncSoon(); };
const act = {
  back() { history.length > 1 ? history.back() : location.hash = '#/'; }, retry() { cache.clear(); render(); },
  sport(d) { S.sport = d.v; S.live = false; render(); }, day(d) { S.day = +d.v; S.live = false; render(); }, live(d) { S.live = !!d.v; render(true); },
  sub(d) { S.sub[d.k] = d.v; render(true); },
  favm(d) { const m = known.get(d.id); if (S.fav.m[d.id]) delete S.fav.m[d.id]; else { S.fav.m[d.id] = { t: m?.t, sport: m?.sport || 'soccer' }; toast(S.set.on ? 'تتابع المباراة، وتنبيهاتها شغالة.' : 'تتابع المباراة. فعّل التنبيهات من الإعدادات.'); } saveFav(); render(true); },
  favt(d) { const k = d.k; if (S.fav.t[k]) delete S.fav.t[k]; else { const t = V.t.cur?.k === k ? V.t.cur : (V.search.t || []).find(x => x.k === k); if (!t) return; S.fav.t[k] = { name: t.name, logo: t.logo, lg: t.lg }; toast(`تتابع ${t.name}.`); } saveFav(); if (route[0] === 'search') put(null, V.search.shown(), tick); else render(true); },
  favl(d) { const l = lgBySlug[d.k]; if (S.fav.l[d.k]) delete S.fav.l[d.k]; else { S.fav.l[d.k] = l.name; toast(`تتابع ${l.name}.`); } saveFav(); if (route[0] === 'search') put(null, V.search.shown(), tick); else render(true); },
  g(d) { const m = known.get(d.id); if (!m || +new Date(m.t) <= Date.now()) return toast('بدأت المباراة وتقفل التوقع.'); const p = S.preds[d.id] || (S.preds[d.id] = { h: 0, a: 0, t: m.t, hn: m.home.name, an: m.away.name, lg: m.lg.slug }), w = d.w === 'home' ? 'h' : 'a'; p[w] = Math.max(0, Math.min(15, p[w] + +d.v)); save('preds', S.preds); render(true); clearTimeout(act['t' + d.id]); if (S.groups.length) act['t' + d.id] = setTimeout(() => api('game', { a: 'pred', uid: S.uid, id: d.id, t: m.t, h: p.h, g: p.a }).catch(e => toast(e.message)), 900); },
  async gnew() { if (!(S.name = $('#nm').value.trim())) return toast('اكتب اسمك أول.'); save('name', S.name); try { const r = await api('game', { a: 'new', uid: S.uid, name: S.name }); addGroup(r.code); } catch (e) { toast(e.message); } },
  async gjoin() { const c = $('#code').value.trim().toUpperCase(); if (!(S.name = $('#nm').value.trim())) return toast('اكتب اسمك أول.'); save('name', S.name); try { const r = await api('game', { a: 'join', uid: S.uid, name: S.name, code: c }); addGroup(r.code); } catch (e) { toast(e.message); } },
  gshare(d) { share(`انضم لمجموعتي بتوقعات صافرة. الرمز: ${d.v}`, location.href.split('#')[0] + '#/game'); },
  share() { const m = V.m.cur; share(m.state === 'pre' ? `${m.home.name} ضد ${m.away.name}، ${dstr(m.t)} ${time(m.t)}` : `${m.home.name} ${m.home.score}، ${m.away.name} ${m.away.score} (${status(m)})`, location.href); },
  async board() { document.body.insertAdjacentHTML('beforeend', '<div class="board" role="dialog" aria-label="شاشة النتيجة"></div>'); boardDraw(); try { wake = await navigator.wakeLock.request('screen'); } catch {} },
  unboard() { $('.board')?.remove(); wake?.release?.(); wake = null; },
  theme(d) { S.set.theme = d.v; save('set', S.set); theme(); render(true); },
  async install() { const p = V.settings.ip; if (p) { p.prompt(); await p.userChoice; V.settings.ip = null; render(true); } }
};
async function addGroup(c) { if (!S.groups.includes(c)) { S.groups.push(c); save('groups', S.groups); } for (const [id, p] of Object.entries(S.preds)) if (+new Date(p.t) > Date.now()) await api('game', { a: 'pred', uid: S.uid, id, t: p.t, h: p.h, g: p.a }).catch(() => {}); render(true); }
async function share(text, url) { try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(text + ' ' + url); toast('انتسخ.'); } catch (e) { if (e.name !== 'AbortError') toast('ما قدرنا نشارك من هالمتصفح.'); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-act]'); if (!b) return; if (b.dataset.act) act[b.dataset.act]?.(b.dataset); else if (location.hash === b.dataset.go) { window.scrollTo(0, 0); render(); } else location.hash = b.dataset.go; });
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; put(null, V.search.shown(), tick); } });
document.addEventListener('change', async e => { const k = e.target.dataset.set; if (!k) return; let v = e.target.checked;
  if (k === 'on' && v) { if (!('Notification' in window)) { v = false; toast('ثبّت التطبيق على الشاشة الرئيسية عشان تشتغل التنبيهات.'); } else if (await Notification.requestPermission().catch(() => 'denied') !== 'granted') { v = false; toast('التنبيهات مرفوضة من إعدادات الجهاز.'); } e.target.checked = v; }
  S.set[k] = v; save('set', S.set); syncSoon(); if (k === 'sound' && v) whistle(); });
addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); $('#view').focus({ preventScroll: true }); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); V.settings.ip = e; if (route[0] === 'settings') render(true); });
addEventListener('keydown', e => { if (e.key === 'Escape') act.unboard(); });
let busy = false;
async function poll() {
  if (busy || document.hidden && (!S.set.on || pushed)) return; busy = true;
  try {
    const sp = [...new Set(['soccer', S.sport, ...Object.keys(S.fav.t).map(k => k.split(':')[0]), ...Object.values(S.fav.m).map(m => m.sport)])];
    for (const s of sp) { const ms = await matches(s, 0).catch(() => []); diff(ms); }
    const typing = document.activeElement?.tagName === 'INPUT', r = route[0] || 'home';
    if (!document.hidden && !typing && ((r === 'home' && S.day === 0) || r === 'mine' || (r === 'm' && V.m.cur?.state !== 'post'))) await render(true);
  } finally { busy = false; }
}
for (const [id, x] of Object.entries(S.fav.m)) if (x.t && +new Date(x.t) < Date.now() - 4 * 864e5) delete S.fav.m[id];
theme(); render(); setInterval(poll, 20000); setTimeout(poll, 4000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
if (!DEMO && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(() => S.set.on && syncPush()).catch(() => {});
window.__safira = { S, poll, render };
})();
