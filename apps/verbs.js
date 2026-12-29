/* English meanings of French and Spanish verbs for the verb conjugator (words.js), the English of each form,
   and finding the verb someone meant when it is misspelt (or typed in English).
   JBR_VERBS.find(lang, typed) -> { verb, fixed, en } or null; JBR_VERBS.en(meaning, tense, person, lang, only3) -> 'I spoke' */
window.JBR_VERBS = (function () {
  'use strict';
  // 'verb=meaning, another meaning; ...' The first meaning is the one put into every tense; only its first word changes (get up -> got up).
  var FR = 'être=be; avoir=have; aller=go; faire=do, make; dire=say, tell; pouvoir=be able to, can; vouloir=want; devoir=have to, must, owe; savoir=know (a fact), know how to; venir=come; ' +
    'tenir=hold; prendre=take; mettre=put, put on; voir=see; boire=drink; lire=read; écrire=write; sortir=go out, leave; partir=leave, set off; dormir=sleep; sentir=feel, smell; servir=serve; ' +
    'courir=run; mourir=die; recevoir=receive; ouvrir=open; offrir=offer, give (a present); couvrir=cover; connaître=know (a person or place); paraître=seem, appear; naître=be born; croire=believe, think; ' +
    'vivre=live; suivre=follow; conduire=drive; traduire=translate; construire=build; produire=produce; détruire=destroy; rire=laugh; sourire=smile; plaire=please; craindre=fear; peindre=paint; ' +
    'éteindre=switch off; atteindre=reach; joindre=join; rejoindre=meet up with, join; se plaindre=complain; s\'asseoir=sit down; falloir=be necessary; pleuvoir=rain; valoir=be worth; envoyer=send; ' +
    'apercevoir=notice; décevoir=disappoint; battre=beat; se battre=fight; vaincre=defeat; résoudre=solve; coudre=sew; cueillir=pick; accueillir=welcome; fuir=run away, flee; revenir=come back; ' +
    'devenir=become; retenir=remember, hold back; obtenir=get, obtain; appartenir=belong; contenir=contain; maintenir=maintain; soutenir=support; prévenir=warn; se souvenir=remember; apprendre=learn; ' +
    'comprendre=understand; surprendre=surprise; promettre=promise; permettre=allow; admettre=admit; remettre=put back, hand in; décrire=describe; s\'inscrire=sign up, enrol; revoir=see again; ' +
    'prévoir=plan, forecast; relire=read again; découvrir=discover; souffrir=suffer; mentir=lie (tell a lie); ressentir=feel; s\'endormir=fall asleep; reconnaître=recognise; disparaître=disappear; ' +
    'apparaître=appear; vendre=sell; attendre=wait, wait for; entendre=hear; s\'entendre=get on; répondre=answer, reply; perdre=lose; descendre=go down, get off; rendre=give back; défendre=defend, forbid; ' +
    'tendre=hold out; mordre=bite; tondre=mow; fondre=melt; interrompre=interrupt; rompre=break, break up; se détendre=relax; finir=finish; choisir=choose; réussir=succeed, pass (an exam); remplir=fill, fill in; ' +
    'grandir=grow up; grossir=put on weight; maigrir=lose weight; rougir=blush; obéir=obey; punir=punish; réfléchir=think, reflect; bâtir=build; agir=act; nourrir=feed; guérir=cure, get better; saisir=seize, grab; ' +
    'établir=establish; investir=invest; fournir=provide; atterrir=land; ralentir=slow down; vieillir=grow old; applaudir=clap, applaud; avertir=warn; envahir=invade; trahir=betray; ' +
    'parler=speak, talk; aimer=like, love; adorer=love; détester=hate; préférer=prefer; manger=eat; acheter=buy; jouer=play; regarder=watch, look at; écouter=listen to; habiter=live; travailler=work; ' +
    'étudier=study; chanter=sing; danser=dance; nager=swim; marcher=walk; arriver=arrive; entrer=go in, enter; rester=stay; tomber=fall; monter=go up, get on; retourner=go back, return; rentrer=go home, come back; ' +
    'passer=spend (time), pass; donner=give; trouver=find; penser=think; chercher=look for; demander=ask; aider=help; utiliser=use; visiter=visit (a place); voyager=travel; commencer=start, begin; essayer=try; ' +
    'payer=pay, pay for; nettoyer=clean; employer=use, employ; ennuyer=bore, annoy; s\'ennuyer=be bored; appeler=call; s\'appeler=be called; jeter=throw, throw away; lever=lift, raise; se lever=get up; ' +
    'mener=lead; amener=bring (someone); emmener=take (someone); promener=walk (a dog); se promener=go for a walk; espérer=hope; répéter=repeat, rehearse; célébrer=celebrate; considérer=consider; ' +
    'inquiéter=worry; s\'inquiéter=worry; posséder=own; compléter=complete; protéger=protect; changer=change; partager=share; ranger=tidy, put away; bouger=move; corriger=correct; diriger=direct, manage; ' +
    'encourager=encourage; arranger=arrange; nager=swim; placer=place, put; lancer=throw, launch; avancer=move forward; prononcer=pronounce; remplacer=replace; menacer=threaten; annoncer=announce; ' +
    'effacer=rub out, delete; laver=wash; se laver=wash (yourself); se brosser=brush (your teeth or hair); se coucher=go to bed; se réveiller=wake up; se doucher=have a shower; se reposer=rest; ' +
    's\'habiller=get dressed; se maquiller=put on make-up; se raser=shave; se dépêcher=hurry; s\'amuser=have fun; se fâcher=get angry; se disputer=argue; s\'occuper=look after, deal with; se sentir=feel; ' +
    'se trouver=be (somewhere); s\'arrêter=stop; arrêter=stop; se marier=get married; se casser=break (a bone); se blesser=hurt yourself; se passer=happen; se rappeler=remember; s\'intéresser=be interested; ' +
    'se préparer=get ready; s\'entraîner=train; se baigner=swim, bathe; se tromper=make a mistake; s\'excuser=apologise; fermer=close, shut; oublier=forget; gagner=win, earn; garder=keep; montrer=show; ' +
    'porter=wear, carry; poser=put down, ask (a question); préparer=prepare; quitter=leave; raconter=tell (a story); recommander=recommend; refuser=refuse; rencontrer=meet; réparer=repair, fix; réserver=book; ' +
    'respecter=respect; rêver=dream; sauter=jump; sembler=seem; signer=sign; skier=ski; sonner=ring; tirer=pull, shoot; toucher=touch; tourner=turn; traverser=cross; tuer=kill; vérifier=check; voler=steal, fly; ' +
    'accepter=accept; accompagner=go with; ajouter=add; allumer=switch on, light; améliorer=improve; apporter=bring; attraper=catch; augmenter=increase; baisser=lower; bavarder=chat; briller=shine; brûler=burn; ' +
    'cacher=hide; casser=break; causer=cause; cesser=stop; coûter=cost; couper=cut; crier=shout; cuisiner=cook; décider=decide; déjeuner=have lunch; dîner=have dinner; dépenser=spend (money); dessiner=draw; ' +
    'deviner=guess; discuter=discuss, chat; durer=last; économiser=save (money); empêcher=prevent; emprunter=borrow; enseigner=teach; éviter=avoid; expliquer=explain; exprimer=express; fêter=celebrate; fumer=smoke; ' +
    'goûter=taste; imaginer=imagine; inviter=invite; laisser=leave, let; louer=rent, hire; manquer=miss; marquer=score, mark; mériter=deserve; mesurer=measure; noter=note; organiser=organise; oser=dare; ' +
    'pardonner=forgive; participer=take part; pêcher=fish; peser=weigh; pleurer=cry; polluer=pollute; pousser=push, grow; pratiquer=practise, do (a sport); présenter=introduce, present; prêter=lend; ' +
    'profiter=make the most of; protester=protest; recycler=recycle; regretter=regret, be sorry; remarquer=notice; remercier=thank; respirer=breathe; retrouver=meet (again), find (again); réveiller=wake (someone); ' +
    'sauver=save, rescue; sécher=dry; soigner=look after, treat; souhaiter=wish; tenter=try, tempt; terminer=finish, end; tousser=cough; trembler=shake, tremble; tricher=cheat; vider=empty; voter=vote; ' +
    'arroser=water; bronzer=sunbathe, get a tan; camper=camp; communiquer=communicate; consommer=consume; contacter=contact; continuer=continue, carry on; copier=copy; créer=create; critiquer=criticise; ' +
    'développer=develop; diminuer=reduce; enregistrer=record; épeler=spell; exister=exist; gaspiller=waste; gérer=manage; grimper=climb; lutter=fight, struggle; neiger=snow; tricoter=knit; télécharger=download; ' +
    'téléphoner=phone; surfer=surf; taper=type, hit; cliquer=click; partager=share; poster=post; aboyer=bark; nettoyer=clean; bricoler=do DIY; cuire=cook (food); plonger=dive; ' +
    'rouler=drive, roll; garer=park; se garer=park; conseiller=advise; décorer=decorate; dépendre=depend; descendre=go down, get off; entrer=go in, enter; fabriquer=make; frapper=knock, hit; habiter=live; ' +
    'jouer=play; loger=stay, put up; mentionner=mention; nommer=name; obliger=force; oublier=forget; paniquer=panic; pêcher=fish; plier=fold; prier=pray; quitter=leave; ramasser=pick up; ' +
    'remarquer=notice; renoncer=give up; renverser=knock over, spill; rentrer=go home, come back; ressembler=look like; réviser=revise; rigoler=laugh; risquer=risk; rouler=drive, roll; saluer=greet; ' +
    'secouer=shake; sauver=save, rescue; souligner=underline; supporter=put up with, support; survivre=survive; tâcher=try; tomber=fall; tracer=draw, trace; transporter=carry, transport; trier=sort; ' +
    'tutoyer=say tu to; vouvoyer=say vous to; zapper=channel-hop';
  var ES = 'ser=be; estar=be; tener=have; ir=go; hacer=do, make; poder=be able to, can; querer=want, love; decir=say, tell; venir=come; poner=put; salir=go out, leave; saber=know (a fact), know how to; ' +
    'dar=give; ver=see, watch; traer=bring; caer=fall; oír=hear; conocer=know (a person or place), meet; conducir=drive; traducir=translate; andar=walk; haber=have (auxiliary); caber=fit; leer=read; ' +
    'creer=believe, think; reír=laugh; sonreír=smile; seguir=follow, carry on; elegir=choose, elect; coger=take, catch; escoger=choose; oler=smell; jugar=play; mantener=keep, maintain; obtener=get, obtain; ' +
    'contener=contain; detener=stop, arrest; entretener=entertain; retener=hold back; componer=compose; proponer=suggest, propose; suponer=suppose; imponer=impose; disponer=have available; oponer=oppose; ' +
    'deshacer=undo, unpack; rehacer=redo; prevenir=prevent, warn; convenir=suit; intervenir=take part; predecir=predict; atraer=attract; distraer=distract; reconocer=recognise; producir=produce; ' +
    'reducir=reduce; introducir=introduce, put in; conseguir=get, manage to; perseguir=chase; pensar=think; cerrar=close, shut; empezar=start, begin; comenzar=start, begin; despertar=wake (someone); ' +
    'despertarse=wake up; sentar=seat; sentarse=sit down; nevar=snow; calentar=heat, warm up; recomendar=recommend; entender=understand; perder=lose, miss; encender=switch on, light; defender=defend; ' +
    'preferir=prefer; sentir=feel, be sorry; sentirse=feel; mentir=lie (tell a lie); divertir=amuse; divertirse=have fun; convertir=turn into, convert; sugerir=suggest; herir=hurt, wound; ' +
    'dormir=sleep; dormirse=fall asleep; morir=die; volver=come back, go back, return; devolver=give back; resolver=solve; mover=move; llover=rain; doler=hurt; soler=usually do; encontrar=find; ' +
    'encontrarse=meet, be (somewhere); contar=count, tell; costar=cost; recordar=remember, remind; almorzar=have lunch; mostrar=show; probar=try, taste; probarse=try on; sonar=ring, sound; soñar=dream; ' +
    'volar=fly; acostar=put to bed; acostarse=go to bed; pedir=ask for, order; servir=serve; repetir=repeat; vestir=dress; vestirse=get dressed; medir=measure; impedir=prevent; despedir=sack, see off; ' +
    'despedirse=say goodbye; corregir=correct; competir=compete; abrir=open; escribir=write; describir=describe; romper=break; cubrir=cover; descubrir=discover; freír=fry; imprimir=print; ' +
    'hablar=speak, talk; comer=eat; vivir=live; gustar=please, be pleasing (me gusta = I like); encantar=delight (me encanta = I love); llevar=wear, carry, take; llamar=call; llamarse=be called; ' +
    'levantar=lift, raise; levantarse=get up; lavar=wash; lavarse=wash (yourself); ducharse=have a shower; bañarse=have a bath, swim; peinarse=comb (your hair); cepillarse=brush (your teeth or hair); ' +
    'maquillarse=put on make-up; afeitarse=shave; quedar=arrange to meet, be left; quedarse=stay; quitar=take off, remove; quitarse=take off (clothes); preocuparse=worry; enfadarse=get angry; ' +
    'aburrirse=be bored; casarse=get married; relajarse=relax; acordarse=remember; irse=leave, go away; ponerse=put on, become; hacerse=become; llevarse=get on, take away; pasear=go for a walk; ' +
    'trabajar=work; estudiar=study; escuchar=listen to; mirar=look at, watch; comprar=buy; cantar=sing; bailar=dance; nadar=swim; caminar=walk; viajar=travel; visitar=visit; tomar=take, drink, have; ' +
    'beber=drink; aprender=learn; comprender=understand; correr=run; vender=sell; deber=have to, must, owe; responder=answer, reply; meter=put in; prometer=promise; temer=fear; ' +
    'recibir=receive; subir=go up, get on, upload; bajar=go down, get off, download; decidir=decide; permitir=allow; compartir=share; asistir=attend; existir=exist; insistir=insist; sufrir=suffer; ' +
    'cumplir=carry out, turn (an age); dividir=divide; discutir=argue, discuss; llegar=arrive; pagar=pay, pay for; buscar=look for; sacar=take out, get (a mark); tocar=touch, play (an instrument); ' +
    'practicar=practise, do (a sport); explicar=explain; aparcar=park; colocar=place; secar=dry; indicar=point out; criticar=criticise; equivocarse=make a mistake; navegar=sail, surf (the internet); ' +
    'entregar=hand in, deliver; cargar=load, charge; apagar=switch off, put out; ganar=win, earn; gastar=spend (money); ayudar=help; necesitar=need; usar=use; utilizar=use; terminar=finish, end; ' +
    'acabar=finish; ayunar=fast; cambiar=change; preparar=prepare; cocinar=cook; limpiar=clean; ordenar=tidy; arreglar=fix, tidy; reciclar=recycle; ahorrar=save (money); alquilar=rent, hire; ' +
    'reservar=book; esperar=wait, wait for, hope; desayunar=have breakfast; cenar=have dinner; charlar=chat; descansar=rest; dejar=leave, let; olvidar=forget; enseñar=teach, show; mandar=send, order; ' +
    'enviar=send; contestar=answer; preguntar=ask; invitar=invite; celebrar=celebrate; regalar=give (a present); amar=love; odiar=hate; molestar=bother, annoy; interesar=interest; importar=matter; ' +
    'parecer=seem; ofrecer=offer; crecer=grow; nacer=be born; agradecer=thank; desaparecer=disappear; aparecer=appear; obedecer=obey; pertenecer=belong; merecer=deserve; establecer=establish; ' +
    'tirar=throw, throw away; empujar=push; tratar=treat, try; intentar=try; lograr=manage to, achieve; montar=ride; patinar=skate; esquiar=ski; pescar=fish; dibujar=draw; pintar=paint; ' +
    'escalar=climb; entrar=go in, enter; pasar=spend (time), pass, happen; quedarse=stay; regresar=come back, go back; tardar=take (time); durar=last; faltar=be missing; sobrar=be left over; ' +
    'cuidar=look after; curar=cure; fumar=smoke; respirar=breathe; gritar=shout; llorar=cry; besar=kiss; abrazar=hug; cruzar=cross; organizar=organise; analizar=analyse; ' +
    'realizar=carry out; utilizar=use; avanzar=move forward; lanzar=throw, launch; alcanzar=reach; rezar=pray; trazar=draw, trace; aterrizar=land; caminar=walk; huir=run away, flee; ' +
    'construir=build; destruir=destroy; incluir=include; contribuir=contribute; concluir=conclude; distribuir=distribute; sustituir=replace; enviar=send; confiar=trust; continuar=continue, carry on; ' +
    'actuar=act; graduarse=graduate; evitar=avoid; contaminar=pollute; proteger=protect; recoger=pick up, collect; dirigir=direct, manage; exigir=demand; fingir=pretend; ' +
    'apoyar=support; votar=vote; marcar=score, dial; cobrar=charge, earn; bucear=dive; chatear=chat online; descargar=download; grabar=record; colgar=hang up, post (online); jubilarse=retire';

  // English verbs that change: base:past:past participle
  var IRR = {};
  ('be:was:been have:had:had do:did:done go:went:gone make:made:made take:took:taken come:came:come see:saw:seen get:got:got give:gave:given find:found:found ' +
    'think:thought:thought tell:told:told become:became:become leave:left:left feel:felt:felt put:put:put bring:brought:brought begin:began:begun keep:kept:kept hold:held:held ' +
    'write:wrote:written stand:stood:stood hear:heard:heard let:let:let mean:meant:meant set:set:set meet:met:met run:ran:run pay:paid:paid sit:sat:sat speak:spoke:spoken ' +
    'lie:lied:lied lead:led:led read:read:read grow:grew:grown lose:lost:lost fall:fell:fallen send:sent:sent build:built:built understand:understood:understood draw:drew:drawn ' +
    'break:broke:broken spend:spent:spent cut:cut:cut rise:rose:risen drive:drove:driven buy:bought:bought wear:wore:worn choose:chose:chosen eat:ate:eaten drink:drank:drunk ' +
    'sleep:slept:slept swim:swam:swum sing:sang:sung fly:flew:flown forget:forgot:forgotten know:knew:known win:won:won teach:taught:taught catch:caught:caught sell:sold:sold ' +
    'throw:threw:thrown hide:hid:hidden ring:rang:rung shut:shut:shut hurt:hurt:hurt steal:stole:stolen wake:woke:woken fight:fought:fought shine:shone:shone bite:bit:bitten ' +
    'light:lit:lit hang:hung:hung lend:lent:lent beat:beat:beaten feed:fed:fed freeze:froze:frozen forgive:forgave:forgiven shake:shook:shaken stick:stuck:stuck bend:bent:bent ' +
    'cost:cost:cost spread:spread:spread hit:hit:hit quit:quit:quit say:said:said ride:rode:ridden show:showed:shown sew:sewed:sewn mow:mowed:mown flee:fled:fled undo:undid:undone ' +
    'redo:redid:redone shoot:shot:shot dive:dived:dived dream:dreamt:dreamt burn:burnt:burnt spell:spelt:spelt learn:learnt:learnt upload:uploaded:uploaded overtake:overtook:overtaken')
    .split(' ').forEach(function (x) { var p = x.split(':'); IRR[p[0]] = [p[1], p[2]]; });
  // a doubled last letter before -ing and -ed: stop -> stopping, stopped
  var DBL = /^(stop|plan|chat|shop|travel|drop|prefer|regret|admit|permit|refer|fit|jog|hug|rob|beg|clap|nod|skip|slip|step|trip|ban|rub|tap|grab|wrap|cancel|control|label|run|swim|get|sit|put|begin|forget|win|cut|hit|set|let|shut|quit|dig|spin|bet|upset|knit|nap|ship|commit|submit|channel-hop)$/;
  // verbs not usually put in -ing: the imperfect of these reads as the simple past (I was, I had, I knew)
  var STATE = /^(be|have|know|like|love|hate|want|need|prefer|believe|understand|remember|seem|belong|own|cost|mean|contain|matter|appear|deserve|depend|exist|fit|please|delight|interest|suppose|look|usually)$/;

  function past(b) { return b === 'panic' ? 'panicked' : IRR[b] ? IRR[b][0] : DBL.test(b) ? b + b.slice(-1) + 'ed' : /e$/.test(b) ? b + 'd' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : b + 'ed'; }
  function part(b) { return IRR[b] ? IRR[b][1] : past(b); }
  function third(b) { return b === 'have' ? 'has' : b === 'do' ? 'does' : b === 'go' ? 'goes' : /(s|x|z|ch|sh|o)$/.test(b) ? b + 'es' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's'; }
  function ing(b) { return b === 'panic' ? 'panicking' : /ie$/.test(b) ? b.slice(0, -2) + 'ying' : /(ee|ye|oe)$/.test(b) || b === 'be' ? b + 'ing' : /[^e]e$/.test(b) ? b.slice(0, -1) + 'ing' : DBL.test(b) ? b + b.slice(-1) + 'ing' : b + 'ing'; }

  // the first meaning, ready to inflect: 'get up (early)' -> ['get', ' up (early)']
  function head(meaning) {
    var m = meaning.split(/,\s*(?![^()]*\))/)[0].replace(/\s*\(me .*\)$/, '');
    var i = m.indexOf(' '); return i < 0 ? [m, ''] : [m.slice(0, i), m.slice(i)];
  }
  var WHO = ['I', 'you', 'he/she', 'we', 'you', 'they'], AM = ['am', 'are', 'is', 'are', 'are', 'are'], WAS = ['was', 'were', 'was', 'were', 'were', 'were'];
  // usually do: soler is only said in the present and imperfect
  var KIND = { 'Present': 'pr', 'Perfect (passé composé)': 'pa', 'Preterite': 'pa', 'Imperfect': 'im', 'Near future': 'nf', 'Future': 'fu', 'Conditional': 'co', 'Pluperfect': 'pl', 'Perfect': 'pe', 'Present continuous': 'pc' };
  function en(meaning, tense, i, only3) {
    var h = head(meaning), b = h[0], rest = h[1], who = only3 ? 'it' : WHO[i], s3 = i === 2 || only3, k = KIND[tense], w;
    if (b === 'usually') w = k === 'im' ? 'used to' : 'usually';   // soler
    if (b === 'be') w = k === 'pr' ? (s3 ? 'is' : AM[i]) : k === 'pa' || k === 'im' ? (s3 ? 'was' : WAS[i]) : null;
    if (!w) w = {
      pr: function () { return s3 ? third(b) : b; },
      pa: function () { return past(b); },
      im: function () { return STATE.test(b) ? past(b) : (s3 ? 'was' : WAS[i]) + ' ' + ing(b); },
      nf: function () { return (s3 ? 'is' : AM[i]) + ' going to ' + b; },
      fu: function () { return 'will ' + b; },
      co: function () { return 'would ' + b; },
      pl: function () { return 'had ' + part(b); },
      pe: function () { return (s3 ? 'has' : 'have') + ' ' + part(b); },
      pc: function () { return (s3 ? 'is' : AM[i]) + ' ' + ing(b); }
    }[k]();
    return who + ' ' + w + rest;
  }

  // ------------------------------------------------------------------ the list, and finding what was meant
  function norm(s) { return String(s).toLowerCase().replace(/[’‘`´]/g, '\'').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  var DICT = {};
  [['fr', FR], ['es', ES]].forEach(function (x) {
    var d = DICT[x[0]] = { list: [], by: {}, en: {} };
    x[1].split(/;\s*/).forEach(function (e) {
      var k = e.indexOf('='), v = e.slice(0, k).trim(), m = e.slice(k + 1).trim();
      if (!v || d.by[norm(v)]) return;
      d.list.push(v); d.by[norm(v)] = { verb: v, en: m };
      m.split(/,\s*(?![^()]*\))/).forEach(function (a) {
        var key = norm(a.replace(/\s*\(.*?\)/g, ''));
        if (key && !d.en[key]) d.en[key] = v;
      });
    });
  });
  // the number of single-letter changes (add, remove, swap, two letters side by side swapped) between two words
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      var low = max + 1;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        if (d[i][j] < low) low = d[i][j];
      }
      if (low > max) return max + 1;
    }
    return d[a.length][b.length];
  }
  // French: 'se laver', 's'amuser', 'me lever' all look for the same verb; Spanish: 'levantarse' or 'me levanto' style is not handled
  function key(lang, s) {
    var n = norm(s);
    if (lang === 'fr') n = n.replace(/^(se|me|te|nous|vous) /, 'se ').replace(/^(s|m|t)'\s*/, 'se ');
    return n;
  }
  function find(lang, typed) {
    var d = DICT[lang]; if (!d) return null;
    var k = key(lang, typed), said = typed.trim().toLowerCase().replace(/’/g, '\'').replace(/\s+/g, ' ');
    if (!k) return null;
    function out(v, m, more) { var o = { verb: v, en: m, fixed: v !== said }; for (var x in more) o[x] = more[x]; return o; }
    var hit = d.by[k] || (lang === 'fr' && d.by[k.replace(/^se ([aeiouhy])/, 's\'$1')]);
    if (hit) return out(hit.verb, hit.en);
    // a reflexive verb that is not in the list, made from one that is: se cacher, secarse
    var bare = lang === 'fr' ? (/^se /.test(k) ? k.slice(3) : /^s'/.test(k) ? k.slice(2) : null) : (/(ar|er|ir)se$/.test(k) ? k.slice(0, -2) : null);
    if (bare && d.by[bare]) {
      var b = d.by[bare].verb;
      return out(lang === 'fr' ? (/^[aeiouhéèêâîôû]/.test(b) ? 's\'' : 'se ') + b : b + 'se', d.by[bare].en);
    }
    // typed in English: 'speak', 'to speak'
    var e = norm(typed).replace(/^to /, '');
    if (d.en[e]) { var x = d.by[norm(d.en[e])]; return out(x.verb, x.en, { english: true }); }
    // the closest verb: one slip for short words, two for longer ones
    var max = k.length <= 3 ? 1 : 2, best = null, bd = max + 1;
    d.list.forEach(function (v) { var dd = dist(k, key(lang, v), Math.min(max, bd - 1)); if (dd < bd) { bd = dd; best = v; } });
    if (!best) return null;
    var y = d.by[norm(best)];
    return out(y.verb, y.en, { guess: true });
  }
  return { find: find, en: en, has: function (lang, v) { return !!DICT[lang].by[key(lang, v)]; }, count: function (lang) { return DICT[lang].list.length; } };
})();
