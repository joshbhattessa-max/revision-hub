/* French and Spanish verb tables for the verb conjugator (words.js). conj(lang, verb) -> {inf, refl, tenses: [[name, [6 forms]]]} */
window.JBR_CONJ = (function () {
  'use strict';
  var VOW = /^[aeiouhâàéèêîïôûœ]/i;

  // ================================================================== French
  var HASP = /^(haï|hai[st]|hurl|hauss|heurt|hach|halet)/;   // h aspiré: je hais, not j'hais
  var FR_P = ['je', 'tu', 'il/elle/on', 'nous', 'vous', 'ils/elles'];
  // irregular verbs: present (6), past participle, future stem, nous stem for the imperfect if unusual
  var FR = {
    'être': { pr: 'suis,es,est,sommes,êtes,sont', pp: 'été', fu: 'ser', im: 'ét' },
    'avoir': { pr: 'ai,as,a,avons,avez,ont', pp: 'eu', fu: 'aur' },
    'aller': { pr: 'vais,vas,va,allons,allez,vont', pp: 'allé', fu: 'ir' },
    'faire': { pr: 'fais,fais,fait,faisons,faites,font', pp: 'fait', fu: 'fer' },
    'dire': { pr: 'dis,dis,dit,disons,dites,disent', pp: 'dit' },
    'pouvoir': { pr: 'peux,peux,peut,pouvons,pouvez,peuvent', pp: 'pu', fu: 'pourr' },
    'vouloir': { pr: 'veux,veux,veut,voulons,voulez,veulent', pp: 'voulu', fu: 'voudr' },
    'devoir': { pr: 'dois,dois,doit,devons,devez,doivent', pp: 'dû', fu: 'devr' },
    'savoir': { pr: 'sais,sais,sait,savons,savez,savent', pp: 'su', fu: 'saur' },
    'venir': { pr: 'viens,viens,vient,venons,venez,viennent', pp: 'venu', fu: 'viendr' },
    'tenir': { pr: 'tiens,tiens,tient,tenons,tenez,tiennent', pp: 'tenu', fu: 'tiendr' },
    'prendre': { pr: 'prends,prends,prend,prenons,prenez,prennent', pp: 'pris' },
    'mettre': { pr: 'mets,mets,met,mettons,mettez,mettent', pp: 'mis' },
    'prévoir': { pr: 'prévois,prévois,prévoit,prévoyons,prévoyez,prévoient', pp: 'prévu', fu: 'prévoir' },
    'voir': { pr: 'vois,vois,voit,voyons,voyez,voient', pp: 'vu', fu: 'verr' },
    'boire': { pr: 'bois,bois,boit,buvons,buvez,boivent', pp: 'bu' },
    'lire': { pr: 'lis,lis,lit,lisons,lisez,lisent', pp: 'lu' },
    'écrire': { pr: 'écris,écris,écrit,écrivons,écrivez,écrivent', pp: 'écrit' },
    'sortir': { pr: 'sors,sors,sort,sortons,sortez,sortent', pp: 'sorti' },
    'partir': { pr: 'pars,pars,part,partons,partez,partent', pp: 'parti' },
    'dormir': { pr: 'dors,dors,dort,dormons,dormez,dorment', pp: 'dormi' },
    'sentir': { pr: 'sens,sens,sent,sentons,sentez,sentent', pp: 'senti' },
    'servir': { pr: 'sers,sers,sert,servons,servez,servent', pp: 'servi' },
    'courir': { pr: 'cours,cours,court,courons,courez,courent', pp: 'couru', fu: 'courr' },
    'mourir': { pr: 'meurs,meurs,meurt,mourons,mourez,meurent', pp: 'mort', fu: 'mourr' },
    'recevoir': { pr: 'reçois,reçois,reçoit,recevons,recevez,reçoivent', pp: 'reçu', fu: 'recevr' },
    'ouvrir': { pr: 'ouvre,ouvres,ouvre,ouvrons,ouvrez,ouvrent', pp: 'ouvert' },
    'offrir': { pr: 'offre,offres,offre,offrons,offrez,offrent', pp: 'offert' },
    'couvrir': { pr: 'couvre,couvres,couvre,couvrons,couvrez,couvrent', pp: 'couvert' },
    'connaître': { pr: 'connais,connais,connaît,connaissons,connaissez,connaissent', pp: 'connu' },
    'paraître': { pr: 'parais,parais,paraît,paraissons,paraissez,paraissent', pp: 'paru' },
    'croire': { pr: 'crois,crois,croit,croyons,croyez,croient', pp: 'cru' },
    'vivre': { pr: 'vis,vis,vit,vivons,vivez,vivent', pp: 'vécu' },
    'suivre': { pr: 'suis,suis,suit,suivons,suivez,suivent', pp: 'suivi' },
    'conduire': { pr: 'conduis,conduis,conduit,conduisons,conduisez,conduisent', pp: 'conduit' },
    'construire': { pr: 'construis,construis,construit,construisons,construisez,construisent', pp: 'construit' },
    'détruire': { pr: 'détruis,détruis,détruit,détruisons,détruisez,détruisent', pp: 'détruit' },
    'plaire': { pr: 'plais,plais,plaît,plaisons,plaisez,plaisent', pp: 'plu' },
    'rire': { pr: 'ris,ris,rit,rions,riez,rient', pp: 'ri' },
    'envoyer': { pr: 'envoie,envoies,envoie,envoyons,envoyez,envoient', pp: 'envoyé', fu: 'enverr' },
    's\'asseoir': { pr: 'assieds,assieds,assied,asseyons,asseyez,asseyent', pp: 'assis', fu: 'assiér' },
    'falloir': { pr: ',,faut,,,', pp: 'fallu', fu: 'faudr', im: 'fall', only3: 1 },
    'pleuvoir': { pr: ',,pleut,,,', pp: 'plu', fu: 'pleuvr', im: 'pleuv', only3: 1 },
    'craindre': { pr: 'crains,crains,craint,craignons,craignez,craignent', pp: 'craint' },
    'peindre': { pr: 'peins,peins,peint,peignons,peignez,peignent', pp: 'peint' },
    'éteindre': { pr: 'éteins,éteins,éteint,éteignons,éteignez,éteignent', pp: 'éteint' },
    'naître': { pr: 'nais,nais,naît,naissons,naissez,naissent', pp: 'né' },
    'joindre': { pr: 'joins,joins,joint,joignons,joignez,joignent', pp: 'joint' },
    'battre': { pr: 'bats,bats,bat,battons,battez,battent', pp: 'battu' },
    'valoir': { pr: 'vaux,vaux,vaut,valons,valez,valent', pp: 'valu', fu: 'vaudr' },
    'vaincre': { pr: 'vaincs,vaincs,vainc,vainquons,vainquez,vainquent', pp: 'vaincu' },
    'résoudre': { pr: 'résous,résous,résout,résolvons,résolvez,résolvent', pp: 'résolu' },
    'coudre': { pr: 'couds,couds,coud,cousons,cousez,cousent', pp: 'cousu' },
    'cueillir': { pr: 'cueille,cueilles,cueille,cueillons,cueillez,cueillent', pp: 'cueilli', fu: 'cueiller' },
    'fuir': { pr: 'fuis,fuis,fuit,fuyons,fuyez,fuient', pp: 'fui' },
    'cuire': { pr: 'cuis,cuis,cuit,cuisons,cuisez,cuisent', pp: 'cuit' },
    'nuire': { pr: 'nuis,nuis,nuit,nuisons,nuisez,nuisent', pp: 'nui' },
    'souffrir': { pr: 'souffre,souffres,souffre,souffrons,souffrez,souffrent', pp: 'souffert' },
    'mentir': { pr: 'mens,mens,ment,mentons,mentez,mentent', pp: 'menti' },
    'conclure': { pr: 'conclus,conclus,conclut,concluons,concluez,concluent', pp: 'conclu' },
    'inclure': { pr: 'inclus,inclus,inclut,incluons,incluez,incluent', pp: 'inclus' },
    'interdire': { pr: 'interdis,interdis,interdit,interdisons,interdisez,interdisent', pp: 'interdit' },
    'rompre': { pr: 'romps,romps,rompt,rompons,rompez,rompent', pp: 'rompu' },
    'suffire': { pr: 'suffis,suffis,suffit,suffisons,suffisez,suffisent', pp: 'suffi' },
    'taire': { pr: 'tais,tais,tait,taisons,taisez,taisent', pp: 'tu' },
    'haïr': { pr: 'hais,hais,hait,haïssons,haïssez,haïssent', pp: 'haï' },
    'bouillir': { pr: 'bous,bous,bout,bouillons,bouillez,bouillent', pp: 'bouilli' },
    'acquérir': { pr: 'acquiers,acquiers,acquiert,acquérons,acquérez,acquièrent', pp: 'acquis', fu: 'acquerr' }
  };
  // look like one of the families below but are regular -ir verbs
  var NOFAM = ['répartir', 'assortir', 'asservir'];
  // verbs made from another, and how much of the borrowed form to drop: revenir like venir, décrire like écrire (drop é)
  var FR_FAM = [['venir', 'venir', 0], ['tenir', 'tenir', 0], ['prendre', 'prendre', 0], ['mettre', 'mettre', 0], ['faire', 'faire', 0], ['voir', 'voir', 0], ['partir', 'partir', 0],
    ['sortir', 'sortir', 0], ['dormir', 'dormir', 0], ['paraître', 'paraître', 0], ['connaître', 'connaître', 0], ['rire', 'rire', 0], ['lire', 'lire', 0], ['suivre', 'suivre', 0], ['vivre', 'vivre', 0],
    ['couvrir', 'couvrir', 0], ['ouvrir', 'ouvrir', 0], ['crire', 'écrire', 1], ['cevoir', 'recevoir', 2], ['duire', 'conduire', 3], ['struire', 'construire', 3], ['envoyer', 'envoyer', 0], ['eindre', 'peindre', 1], ['aindre', 'craindre', 2], ['oindre', 'joindre', 1],
    ['battre', 'battre', 0], ['vaincre', 'vaincre', 0], ['rompre', 'rompre', 0], ['cueillir', 'cueillir', 0], ['courir', 'courir', 0], ['sentir', 'sentir', 0], ['mentir', 'mentir', 0], ['servir', 'servir', 0], ['fuir', 'fuir', 0],
    ['plaire', 'plaire', 0], ['clure', 'conclure', 3], ['quérir', 'acquérir', 2], ['redire', 'dire', 0], ['dire', 'interdire', 5]];
  // with être in the passé composé (and every reflexive verb)
  var ETRE = ['aller', 'venir', 'arriver', 'partir', 'entrer', 'sortir', 'monter', 'descendre', 'naître', 'mourir', 'rester', 'tomber', 'retourner', 'devenir', 'revenir', 'rentrer', 'parvenir', 'repartir', 'ressortir', 'redescendre', 'remonter', 'retomber', 'intervenir', 'décéder'];
  FR_FAM.sort(function (a, b) { return b[0].length - a[0].length; });
  function frBase(inf) {
    if (FR[inf]) return { d: FR[inf], map: function (w) { return w; } };
    if (NOFAM.indexOf(inf) >= 0) return null;
    for (var i = 0; i < FR_FAM.length; i++) {
      var f = FR_FAM[i];
      if (inf.length > f[0].length && inf.slice(-f[0].length) === f[0]) {
        var keep = inf.slice(0, inf.length - (f[1].length - f[2]));
        return { d: FR[f[1]], map: (function (k, cut) { return function (w) { return w ? k + w.slice(cut) : w; }; })(keep, f[2]) };
      }
    }
    return null;
  }
  var DOUBLE = /(appel|rappel|jet|rejet|projet|épel|renouvel|ficel|étiquet|feuillet)$/;
  // -er spelling changes: mangeons, commençons, achète, appelle, préfère, paie
  function frSpell(st, x) {
    var soft = /^[ao]/.test(x), mute = x === 'e' || x === 'es' || x === 'ent';
    if (soft && /g$/.test(st)) return st + 'e' + x;
    if (soft && /c$/.test(st)) return st.slice(0, -1) + 'ç' + x;
    if (!mute) return st + x;
    if (DOUBLE.test(st)) return st + st.slice(-1) + x;
    if (/(^|[^aeiouyé])e[^aeiouyé]$/.test(st)) return st.replace(/e([^aeiouyé])$/, 'è$1') + x;
    if (/é[^aeiouyé]{1,2}$/.test(st)) return st.replace(/é([^aeiouyé]{1,2})$/, 'è$1') + x;
    if (/[aou]y$/.test(st)) return st.slice(0, -1) + 'i' + x;
    return st + x;
  }
  function frReg(inf) {
    var end = inf.slice(-2), st = inf.slice(0, -2);
    if (end === 'er') return { pr: ['e', 'es', 'e', 'ons', 'ez', 'ent'].map(function (x) { return frSpell(st, x); }), pp: st + 'é' };
    if (end === 'ir') return { pr: ['is', 'is', 'it', 'issons', 'issez', 'issent'].map(function (x) { return st + x; }), pp: st + 'i' };
    if (end === 're') return { pr: ['s', 's', '', 'ons', 'ez', 'ent'].map(function (x) { return st + x; }), pp: st + 'u' };
    return null;
  }
  function frFuture(inf) {
    if (/re$/.test(inf)) return inf.slice(0, -1);
    if (/er$/.test(inf)) {
      var st = inf.slice(0, -2);
      // achèterai, appellerai, paierai; but préférerai keeps its é
      if (DOUBLE.test(st) || /(^|[^aeiouyé])e[^aeiouyé]$/.test(st) || /[aou]y$/.test(st)) return frSpell(st, 'e') + 'r';
    }
    return inf;
  }
  function fr(verb) {
    var v = verb.trim().toLowerCase().replace(/’/g, '\''), refl = false, m = /^(se |s')(.+)$/.exec(v);
    if (m) { refl = true; v = v === 's\'asseoir' ? v : m[2]; }
    if (v === 'asseoir') { v = 's\'asseoir'; refl = true; }
    if (!/(er|ir|re|oir|ïr)$/.test(v)) return null;
    var b = frBase(v), pr, pp, fu, nous, d = b && b.d;
    if (b) {
      pr = d.pr.split(',').map(b.map); pp = b.map(d.pp); fu = d.fu ? b.map(d.fu) : frFuture(v);
      nous = d.im ? b.map(d.im) : pr[3].replace(/ons$/, '');
    } else {
      var r = frReg(v); if (!r) return null;
      pr = r.pr; pp = r.pp; fu = frFuture(v); nous = pr[3].replace(/ons$/, '');
    }
    var bare = v.replace(/^s'/, ''), only3 = d && d.only3 || v === 'neiger', etre = refl || ETRE.indexOf(bare) >= 0;
    var IM = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'], FU = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];
    // nous mangions (not mangeions), commencions
    function imp(i) { var st = nous; if (/^i/.test(IM[i])) st = st.replace(/ge$/, 'g').replace(/ç$/, 'c'); return st + IM[i]; }
    var REF = ['me', 'te', 'se', 'nous', 'vous', 'se'], AV = ['ai', 'as', 'a', 'avons', 'avez', 'ont'], ET = ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'];
    function pron(i, w) {
      if (!w) return '';
      if (refl) w = me(i, w);
      if (only3) return 'il ' + w;
      return i === 0 && VOW.test(w) && !HASP.test(w) ? 'j\'' + w : FR_P[i] + ' ' + w;
    }
    function me(i, w) { return (/e$/.test(REF[i]) && VOW.test(w) ? REF[i].slice(0, -1) + '\'' : REF[i] + ' ') + w; }
    // être: the participle agrees; assis takes no extra s in the plural
    function agree(i) { return etre ? pp + (i < 3 ? '(e)' : /s$/.test(pp) ? '(es)' : '(e)s') : pp; }
    function all(fn) { return [0, 1, 2, 3, 4, 5].map(function (i) { return only3 && i !== 2 ? '' : fn(i); }); }
    var ALLER = ['vais', 'vas', 'va', 'allons', 'allez', 'vont'];
    return {
      inf: (refl ? (VOW.test(bare) ? 's\'' : 'se ') : '') + bare, refl: refl, pp: pp, aux: etre ? 'être' : 'avoir',
      people: only3 ? ['', '', 'il', '', '', ''] : FR_P,
      tenses: [
        ['Present', all(function (i) { return pron(i, pr[i]); })],
        ['Perfect (passé composé)', all(function (i) { return pron(i, (etre ? ET : AV)[i] + ' ' + agree(i)); })],
        ['Imperfect', all(function (i) { return pron(i, imp(i)); })],
        ['Near future', all(function (i) { return (only3 ? 'il' : FR_P[i]) + ' ' + ALLER[i] + ' ' + (refl ? me(i, bare) : bare); })],
        ['Future', all(function (i) { return pron(i, fu + FU[i]); })],
        ['Conditional', all(function (i) { return pron(i, fu + IM[i]); })],
        ['Pluperfect', all(function (i) { return pron(i, (etre ? ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'] : ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'])[i] + ' ' + agree(i)); })]
      ]
    };
  }

  // ================================================================== Spanish
  var ES_P = ['yo', 'tú', 'él/ella/usted', 'nosotros', 'vosotros', 'ellos/ellas/ustedes'];
  var ES = {
    ser: { pr: 'soy,eres,es,somos,sois,son', pt: 'fui,fuiste,fue,fuimos,fuisteis,fueron', im: 'era,eras,era,éramos,erais,eran', pp: 'sido' },
    estar: { pr: 'estoy,estás,está,estamos,estáis,están', pt: 'estuve,estuviste,estuvo,estuvimos,estuvisteis,estuvieron', pp: 'estado' },
    ir: { pr: 'voy,vas,va,vamos,vais,van', pt: 'fui,fuiste,fue,fuimos,fuisteis,fueron', im: 'iba,ibas,iba,íbamos,ibais,iban', pp: 'ido' },
    tener: { pr: 'tengo,tienes,tiene,tenemos,tenéis,tienen', ps: 'tuv', fu: 'tendr' },
    hacer: { pr: 'hago,haces,hace,hacemos,hacéis,hacen', pt: 'hice,hiciste,hizo,hicimos,hicisteis,hicieron', fu: 'har', pp: 'hecho' },
    poder: { pr: 'puedo,puedes,puede,podemos,podéis,pueden', ps: 'pud', fu: 'podr' },
    querer: { pr: 'quiero,quieres,quiere,queremos,queréis,quieren', ps: 'quis', fu: 'querr' },
    decir: { pr: 'digo,dices,dice,decimos,decís,dicen', pt: 'dije,dijiste,dijo,dijimos,dijisteis,dijeron', fu: 'dir', pp: 'dicho' },
    venir: { pr: 'vengo,vienes,viene,venimos,venís,vienen', ps: 'vin', fu: 'vendr' },
    poner: { pr: 'pongo,pones,pone,ponemos,ponéis,ponen', ps: 'pus', fu: 'pondr', pp: 'puesto' },
    salir: { pr: 'salgo,sales,sale,salimos,salís,salen', fu: 'saldr' },
    saber: { pr: 'sé,sabes,sabe,sabemos,sabéis,saben', ps: 'sup', fu: 'sabr' },
    dar: { pr: 'doy,das,da,damos,dais,dan', pt: 'di,diste,dio,dimos,disteis,dieron' },
    ver: { pr: 'veo,ves,ve,vemos,veis,ven', pt: 'vi,viste,vio,vimos,visteis,vieron', im: 'veía,veías,veía,veíamos,veíais,veían', pp: 'visto' },
    traer: { pr: 'traigo,traes,trae,traemos,traéis,traen', pt: 'traje,trajiste,trajo,trajimos,trajisteis,trajeron' },
    caer: { pr: 'caigo,caes,cae,caemos,caéis,caen', pt: 'caí,caíste,cayó,caímos,caísteis,cayeron', pp: 'caído' },
    oír: { pr: 'oigo,oyes,oye,oímos,oís,oyen', pt: 'oí,oíste,oyó,oímos,oísteis,oyeron', pp: 'oído' },
    conocer: { pr: 'conozco,conoces,conoce,conocemos,conocéis,conocen' },
    conducir: { pr: 'conduzco,conduces,conduce,conducimos,conducís,conducen', pt: 'conduje,condujiste,condujo,condujimos,condujisteis,condujeron' },
    traducir: { pr: 'traduzco,traduces,traduce,traducimos,traducís,traducen', pt: 'traduje,tradujiste,tradujo,tradujimos,tradujisteis,tradujeron' },
    andar: { ps: 'anduv' },
    haber: { pr: 'he,has,ha,hemos,habéis,han', ps: 'hub', fu: 'habr' },
    caber: { pr: 'quepo,cabes,cabe,cabemos,cabéis,caben', ps: 'cup', fu: 'cabr' },
    leer: { pt: 'leí,leíste,leyó,leímos,leísteis,leyeron', pp: 'leído' },
    creer: { pt: 'creí,creíste,creyó,creímos,creísteis,creyeron', pp: 'creído' },
    reír: { pr: 'río,ríes,ríe,reímos,reís,ríen', pt: 'reí,reíste,rió,reímos,reísteis,rieron', pp: 'reído' },
    seguir: { pr: 'sigo,sigues,sigue,seguimos,seguís,siguen' },
    elegir: { pr: 'elijo,eliges,elige,elegimos,elegís,eligen' },
    coger: { pr: 'cojo,coges,coge,cogemos,cogéis,cogen' },
    escoger: { pr: 'escojo,escoges,escoge,escogemos,escogéis,escogen' },
    oler: { pr: 'huelo,hueles,huele,olemos,oléis,huelen' },
    jugar: { stem: 'ue', pr: 'juego,juegas,juega,jugamos,jugáis,juegan' },
    freír: { pr: 'frío,fríes,fríe,freímos,freís,fríen', pt: 'freí,freíste,frio,freímos,freísteis,frieron' },
    valer: { pr: 'valgo,vales,vale,valemos,valéis,valen', fu: 'valdr' },
    satisfacer: { pr: 'satisfago,satisfaces,satisface,satisfacemos,satisfacéis,satisfacen', pt: 'satisfice,satisficiste,satisfizo,satisficimos,satisficisteis,satisficieron', fu: 'satisfar' },
    cocer: { pr: 'cuezo,cueces,cuece,cocemos,cocéis,cuecen' },
    adquirir: { pr: 'adquiero,adquieres,adquiere,adquirimos,adquirís,adquieren' }
  };
  // from another verb: mantener like tener, componer like poner...
  var ES_LIKE = { tener: ['mantener', 'obtener', 'contener', 'detener', 'entretener', 'retener'], poner: ['componer', 'proponer', 'suponer', 'imponer', 'disponer', 'oponer'],
    hacer: ['deshacer', 'rehacer'], reír: ['sonreír'], venir: ['prevenir', 'convenir', 'intervenir'], decir: ['predecir', 'contradecir'], traer: ['atraer', 'distraer'], conocer: ['reconocer', 'desconocer'],
    seguir: ['conseguir', 'perseguir'] };
  var IE = ['pensar', 'cerrar', 'empezar', 'comenzar', 'despertar', 'sentar', 'nevar', 'calentar', 'recomendar', 'entender', 'perder', 'querer', 'encender', 'defender', 'preferir', 'sentir', 'mentir', 'divertir', 'convertir', 'herir', 'tener', 'venir', 'atravesar', 'merendar', 'fregar', 'regar', 'negar', 'gobernar', 'apretar', 'sugerir', 'hervir', 'advertir', 'consentir', 'referir', 'requerir', 'confesar', 'encerrar', 'sembrar', 'temblar', 'tropezar', 'ascender', 'descender', 'extender', 'atender', 'tender', 'helar', 'acertar', 'enterrar'];
  var UE = ['poder', 'dormir', 'morir', 'volver', 'devolver', 'resolver', 'mover', 'llover', 'doler', 'soler', 'encontrar', 'contar', 'costar', 'recordar', 'almorzar', 'mostrar', 'probar', 'sonar', 'soñar', 'volar', 'acostar', 'aprobar', 'colgar', 'demostrar', 'jugar', 'oler', 'torcer', 'acordar', 'rodar', 'soltar', 'renovar', 'comprobar', 'consolar', 'envolver', 'revolver', 'remover', 'promover', 'morder', 'volcar', 'rogar', 'forzar', 'esforzar'];
  var EI = ['pedir', 'servir', 'repetir', 'vestir', 'seguir', 'conseguir', 'elegir', 'medir', 'impedir', 'despedir', 'reír', 'sonreír', 'freír', 'corregir', 'competir', 'rendir', 'teñir', 'reñir', 'gemir', 'derretir'];
  // the i or u is stressed, so written with an accent: envío, continúo, reúno
  var ACC = ['enviar', 'confiar', 'esquiar', 'guiar', 'vaciar', 'liar', 'fiar', 'espiar', 'variar', 'continuar', 'actuar', 'graduar', 'situar', 'evaluar', 'reunir', 'prohibir'];
  var ES_PP = { abrir: 'abierto', escribir: 'escrito', volver: 'vuelto', devolver: 'devuelto', resolver: 'resuelto', morir: 'muerto', romper: 'roto', cubrir: 'cubierto', descubrir: 'descubierto', freír: 'frito', imprimir: 'impreso', satisfacer: 'satisfecho', proveer: 'provisto', describir: 'descrito' };
  function strip(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function stemChange(st, kind) {
    // change the last e/o/u of the stem
    var i = Math.max(st.lastIndexOf(kind === 'ue' ? (st.lastIndexOf('o') >= 0 ? 'o' : 'u') : 'e'));
    if (i < 0) return st;
    return st.slice(0, i) + (kind === 'ue' && st[i] === 'u' ? 'ue' : kind) + st.slice(i + 1);
  }
  function es(verb) {
    var v = verb.trim().toLowerCase(), refl = false;
    if (/se$/.test(v) && /(ar|er|ir|ír)se$/.test(v)) { refl = true; v = v.slice(0, -2); }
    if (!/(ar|er|ir|ír)$/.test(v)) return null;
    var like = null; Object.keys(ES_LIKE).forEach(function (k) { if (ES_LIKE[k].indexOf(v) >= 0) like = k; });
    var d = ES[v], pre = '';
    if (!d && like) { d = ES[like]; pre = v.slice(0, v.length - like.length); }
    // producir, reducir, introducir... go like conducir
    if (!d && /ducir$/.test(v)) { d = {}; Object.keys(ES.conducir).forEach(function (k) { d[k] = ES.conducir[k].replace(/con/g, ''); }); pre = v.slice(0, -5); like = null; }
    d = d || {};
    function P(s) { return s.split(',').map(function (w) { return pre + w; }); }
    var end = strip(v.slice(-2)), st = v.slice(0, -2), ar = end === 'ar', er = end === 'er';
    var kind = IE.indexOf(v) >= 0 || (like && IE.indexOf(like) >= 0) ? 'ie' : UE.indexOf(v) >= 0 || (like && UE.indexOf(like) >= 0) ? 'ue' : EI.indexOf(v) >= 0 || (like && EI.indexOf(like) >= 0) ? 'i' : null;
    // present
    var E1 = ar ? ['o', 'as', 'a', 'amos', 'áis', 'an'] : er ? ['o', 'es', 'e', 'emos', 'éis', 'en'] : ['o', 'es', 'e', 'imos', 'ís', 'en'];
    var pr = d.pr ? P(d.pr) : E1.map(function (x, i) {
      var s = kind && i !== 3 && i !== 4 ? stemChange(st, kind) : st;
      if (i === 0) { if (/g$/.test(s) && !ar) s = s.slice(0, -1) + 'j'; if (/[^aeiou]c$/.test(s) && !ar) s = s.slice(0, -1) + 'z'; if (/gu$/.test(s) && !ar) s = s.slice(0, -2) + 'g'; if (/[aeiou]c$/.test(s) && !ar && v !== 'cocer') s = s.slice(0, -1) + 'zc'; }
      if (/uir$/.test(v) && !/guir$/.test(v) && i !== 3 && i !== 4) s = s + 'y';
      if (ACC.indexOf(v) >= 0 && i !== 3 && i !== 4) s = s.replace(/[iu](?=[^iu]*$)/, function (c) { return c === 'i' ? 'í' : 'ú'; });
      return s + x;
    });
    // preterite
    var pt;
    if (d.pt) pt = P(d.pt);
    else if (d.ps) pt = ['e', 'iste', 'o', 'imos', 'isteis', 'ieron'].map(function (x) { return pre + d.ps + x; });
    else {
      var E2 = ar ? ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'] : ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'];
      pt = E2.map(function (x, i) {
        var s = st, third = i === 2 || i === 5;
        // -ir verbs that change their stem do so in the preterite too, only for él and ellos: pidió, durmió, sintió
        if (third && kind && /[ií]r$/.test(v)) {
          var j = kind === 'ue' ? st.lastIndexOf('o') : st.lastIndexOf('e');
          if (j >= 0) s = st.slice(0, j) + (kind === 'ue' ? 'u' : 'i') + st.slice(j + 1);
        }
        if (i === 0 && ar && /gu$/.test(s)) return s.slice(0, -1) + 'ü' + x;
        if (i === 0 && ar) { if (/c$/.test(s)) s = s.slice(0, -1) + 'qu'; else if (/g$/.test(s)) s = s + 'u'; else if (/z$/.test(s)) s = s.slice(0, -1) + 'c'; }
        if (!ar && (/[aeoü]$/.test(s) || /[^gq]u$/.test(s)) && third) return s + (i === 2 ? 'yó' : 'yeron');
        if (!ar && /[aeo]$/.test(s) && i !== 0) x = x.replace(/^i(?=ste|mos)/, 'í');
        if (!ar && /ñ$/.test(s) && (i === 2 || i === 5)) return s + (i === 2 ? 'ó' : 'eron');
        return s + x;
      });
    }
    var im = d.im ? P(d.im) : (ar ? ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'] : ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían']).map(function (x) { return st + x; });
    var fu = d.fu ? pre + d.fu : strip(v.slice(-2)) === 'ir' && /ír$/.test(v) ? v.replace(/ír$/, 'ir') : v;
    var FU = ['é', 'ás', 'á', 'emos', 'éis', 'án'], CO = ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'];
    var pp = d.pp ? pre + d.pp : ES_PP[v] || (like && ES_PP[like] ? pre + ES_PP[like] : null) || (ar ? st + 'ado' : (/[aeo]$/.test(st) ? st + 'ído' : st + 'ido'));
    if (v === 'rehacer') { pt[0] = 'rehíce'; pt[2] = 'rehízo'; }
    if (v === 'sonreír') pt[2] = 'sonrió';
    if (v === 'reír') pt[2] = 'rio';
    var HE = ['he', 'has', 'ha', 'hemos', 'habéis', 'han'], IR = ['voy', 'vas', 'va', 'vamos', 'vais', 'van'], REF = ['me', 'te', 'se', 'nos', 'os', 'se'];
    var only3 = v === 'llover' || v === 'nevar';
    function p(i, w) { return (refl ? REF[i] + ' ' : '') + w; }
    function six(fn) { return [0, 1, 2, 3, 4, 5].map(function (i) { return only3 && i !== 2 ? '' : fn(i); }); }
    return {
      inf: v + (refl ? 'se' : ''), refl: refl, pp: pp, people: only3 ? ['', '', 'él', '', '', ''] : ES_P,
      tenses: [
        ['Present', six(function (i) { return p(i, pr[i]); })],
        ['Preterite', six(function (i) { return p(i, pt[i]); })],
        ['Imperfect', six(function (i) { return p(i, im[i]); })],
        ['Near future', six(function (i) { return IR[i] + ' a ' + v + (refl ? REF[i] : ''); })],
        ['Future', six(function (i) { return p(i, fu + FU[i]); })],
        ['Conditional', six(function (i) { return p(i, fu + CO[i]); })],
        ['Perfect', six(function (i) { return p(i, HE[i] + ' ' + pp); })],
        ['Present continuous', six(function (i) { return p(i, ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'][i] + ' ' + gerund(v, st, ar, kind, like, pre)); })]
      ]
    };
  }
  function gerund(v, st, ar, kind, like, pre) {
    var irr = { ir: 'yendo', poder: 'pudiendo', decir: 'diciendo', venir: 'viniendo', dormir: 'durmiendo', morir: 'muriendo', leer: 'leyendo', oír: 'oyendo', caer: 'cayendo', traer: 'trayendo', creer: 'creyendo', reír: 'riendo', freír: 'friendo', ser: 'siendo' };
    if (irr[v]) return irr[v];
    if (like && irr[like]) return pre + irr[like];
    if (ar) return st + 'ando';
    if (/[aeo]$/.test(st)) return st + 'yendo';
    if (/ñ$/.test(st)) return st.replace(/e(?=ñ$)/, kind === 'i' ? 'i' : 'e') + 'endo';
    if (/ir$/.test(v) && kind === 'i') { var k = st.lastIndexOf('e'); return st.slice(0, k) + 'i' + st.slice(k + 1) + 'iendo'; }
    if (/ir$/.test(v) && kind === 'ie') { var j = st.lastIndexOf('e'); return st.slice(0, j) + 'i' + st.slice(j + 1) + 'iendo'; }
    if (/uir$/.test(v) && !/guir$/.test(v)) return st + 'yendo';
    return st + 'iendo';
  }

  return function (lang, verb) { return lang === 'es' ? es(verb) : fr(verb); };
})();
