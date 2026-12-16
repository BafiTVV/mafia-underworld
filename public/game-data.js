const characters=[
['Isabella Moretti',3,'Obchodnice','Jednou za svůj tah může odhodit jednu kartu a líznout si dvě nové.'],['Nico Ferraro',3,'Informace','Jednou za kolo může zjistit jednu náhodnou kartu z ruky vybraného hráče.'],['Elena Rossi',3,'Štěstí','Jednou za svůj tah může vyměnit jednu kartu z ruky za vrchní kartu balíčku.'],['Paolo Vitale',3,'Rychlé ruce','Na začátku tahu si lízne jednu kartu navíc, pokud má nejvýše dvě karty.'],['Lucia Bellini',3,'Rozptýlení','Může zrušit efekt karty, která ji přímo cílí; přímý útok tím nezruší.'],['Bruno Costa',3,'Hazard','Jednou za svůj tah může odhodit jednu kartu a líznout si jednu novou.'],['Vera Conti',3,'Kapsářka','Jednou za svůj tah může vzít náhodnou kartu hráči, který má alespoň 4 karty.'],['Alberto Marino',3,'Právník','Jednou za hru může při ztrátě posledního života zůstat na 1 životě.'],['Vittorio Romano',4,'Autorita','Jednou za svůj tah může dobrat jednu kartu, pokud předtím zahrál alespoň jednu kartu.'],['Marco Russo',4,'Ochránce','Jednou za kolo může převzít jeden útok mířený na jiného hráče.'],['Thomas Reed',4,'Vyšetřovatel','Na začátku tahu si lízne jednu kartu navíc, pokud má nejvýše 2 karty v ruce.'],['Giuseppe Moretti',4,'Účetní','Na konci svého tahu může odhodit jednu kartu a dobrat jednu novou.'],['Daniel Brooks',4,'Řidič','Jednou za kolo může uniknout efektu karty, která ho přímo cílí.'],['Rosa Moretti',4,'Matriarcha','Když jiný hráč ztratí život, může jednou za kolo dobrat jednu kartu.'],['Samuel Cooper',4,'Barman','Jednou za svůj tah může odhodit jednu kartu a obnovit si jeden život.'],['Lorenzo De Luca',4,'Vyjednavač','Jednou za svůj tah může nabídnout výměnu jedné karty s jiným hráčem.'],['Frank Sullivan',4,'Zbrojíř','Na začátku tahu si lízne jednu kartu navíc, pokud nemá obrannou kartu.'],['Catherine Walsh',4,'Organizátorka','Na začátku tahu si lízne jednu kartu navíc a následně jednu odhodí.'],['Jack Malone',4,'Tvrdý chlap','Při vyřazení jiné postavy může jednou za hru získat jednu kartu.'],['Edward Collins',4,'Novinář','Jednou za svůj tah může nahlédnout na vrchní dvě karty balíčku a zvolit si jednu.'],['Salvatore Greco',4,'Neústupný','Nemá aktivní schopnost. Má vysoký počet životů.'],['Antonio Bellucci',4,'Zkušenosti','Jednou za hru si může dobrat dvě karty.'],['Charles Bennett',4,'Veterán','Když mu zbývají 2 životy, může jednou za tah odhodit kartu a dobrat novou.'],['Richard Hayes',4,'Boháč','Na začátku hry dostane dvě dodatečné karty.'],
["Vito “Řezník” Moretti",4,"Vykonavatel","Pokud je Poprava tvou první zahranou kartou v tahu, cíl se jí nemůže bránit kartou Úhyb do stínu."],
["Luca “Dvojitá hlaveň” Rossi",4,"Bojovník","Zbraně s dostřelem 1 mají pro něj dostřel 2. Při útoku ze vzdálenosti 1 způsobí o 1 poškození navíc, pokud cíl nemá vyložené modré vybavení."],
["Frankie “Kulomet” Castellano",4,"Střelec","Může zahrát Úhyb do stínu jako Popravu a Popravu jako Úhyb do stínu."],
["Sal “Pyroman” DeLuca",4,"Sabotér","Kdykoli zahraje Žhářský útok nebo zničí soupeři vyloženou modrou kartu, dobere si 1 kartu."],
["Don Carlo “Pavouk” Conti",4,"Stratég","Na začátku tahu se podívá na vrchní 3 karty balíčku, 2 si nechá a 1 položí lícem nahoru na odhazovací balíček."],
["Sophia “Černá vdova” Bellini",4,"Manipulátorka","Když jí soupeř bere kartu nebo na ni zahraje Výpalné či Žhářský útok, musí jí nejprve dát 1 kartu z ruky, jinak akce neproběhne."],
["Marco “Účetní” Ferretti",4,"Finančník","Na začátku tahu může odhodit 1 kartu z ruky a vzít si vrchní kartu odhazovacího balíčku."],
["Elena “Špionka” Vance",3,"Špionka","Vidí všechny hráče na vzdálenost o 1 menší. Jednou za tah se může podívat na 1 náhodnou kartu v ruce hráče na vzdálenost 1."],
["Tony “Stín” Gambino",3,"Mistr úniku","Ostatní hráči ho vidí na vzdálenost o 1 větší. Efekt Černé listiny na něj neplatí."],
["“Teflonový” Johnny Rizzo",4,"Neprůstřelný","Kdykoli je cílem útoku, může odhodit 1 modrou kartu z ruky a útok zrušit."],
["Matteo “Hrobař” Greco",4,"Sběratel","Kdykoli je jiný hráč vyřazen, vezme si všechny jeho karty z ruky i ze stolu a vyléčí si 1 život."],
["Dr. Viktor “Řezník z přístavu” Kovács",4,"Doktor","Během svého tahu může odhodit 2 karty stejné barvy (hnědé nebo modré) a vyléčit si 1 život."],
["Al “Kmotr” Capone",4,"Boss","Po zahrání Výpalného nebo Hostiny u Dona na něj ostatní nemohou útočit do začátku jeho příštího tahu, pokud mu předtím nedají 1 kartu z ruky."],
["Vinny “Pojistka” Mancini",4,"Přeživší","Pokaždé, když ztratí život, dobere si 1 kartu. Pokud má prázdnou ruku, jeho limit ruky se do konce kola zvýší o 2."],
["Gino “Falešný hráč” Morelli",4,"Hazardér","Při Vyřizování účtů a jiném porovnávání hodnot se jeho karta počítá o 3 výše. Po vyhraném Vyřizování účtů si dobere 1 kartu."],
["Rosa “Pašeračka” Santoro",4,"Pašeračka","Na konci tahu si může ponechat v ruce o 2 karty více, než kolik má aktuálně životů."]
];

const roles={Don:{team:'mafia',public:true},'Pravá ruka':{team:'mafia'},'Člen rodiny':{team:'mafia'},Detektiv:{team:'law'},Inspektor:{team:'law'},Informátor:{team:'law'}};

const roleSets={4:['Don','Pravá ruka','Detektiv','Informátor'],5:['Don','Pravá ruka','Detektiv','Detektiv','Informátor'],6:['Don','Pravá ruka','Člen rodiny','Člen rodiny','Detektiv','Informátor'],7:['Don','Pravá ruka','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Informátor'],8:['Don','Pravá ruka','Člen rodiny','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Informátor'],9:['Don','Pravá ruka','Člen rodiny','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Inspektor','Informátor'],10:['Don','Pravá ruka','Člen rodiny','Člen rodiny','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Inspektor','Informátor']};

const cardDefs=[
{name:'Přepadení',type:'Útok',desc:'Hráč v dosahu tvé zbraně ztratí 1 život, pokud se neubrání.',kind:'attack',range:1,qty:5,mark:'⚔'},
{name:'Přestřelka',type:'Útok',desc:'Hráč v dosahu tvé zbraně ztratí 1 život, pokud se neubrání.',kind:'attack',range:2,qty:4,mark:'✦'},
{name:'Zúčtování',type:'Útok',desc:'Hráč v dosahu tvé zbraně ztratí 1 život, pokud se neubrání.',kind:'attack',range:1,qty:4,mark:'♠'},
{name:'Překvapení',type:'Útok',desc:'Hráč v dosahu tvé zbraně ztratí 1 život, pokud se neubrání.',kind:'attack',range:1,qty:4,mark:'✧'},
{name:'Zásah',type:'Útok',desc:'Hráč v dosahu tvé zbraně ztratí 1 život, pokud se neubrání.',kind:'attack',range:2,qty:3,mark:'♦'},
{name:'Krytí',type:'Obrana',desc:'Zruší jeden útok proti tobě.',kind:'defense',qty:7,mark:'▣'},
{name:'Úhyb',type:'Obrana',desc:'Zruší jeden útok proti tobě a lízni si kartu.',kind:'defenseDraw',qty:4,mark:'↗'},
{name:'Pevná obrana',type:'Obrana',desc:'Zruší útok; poté odhoď jednu kartu, pokud ji máš.',kind:'defenseDiscard',qty:4,mark:'⬟'},
{name:'Revolver',type:'Zbraň',desc:'Trvalé vybavení. Dosah útoku 2.',kind:'weapon',range:2,qty:3,mark:'⌖'},
{name:'Brokovnice',type:'Zbraň',desc:'Trvalé vybavení. Dosah 1. Při zásahu cíl odhodí jednu kartu.',kind:'weaponShotgun',range:1,qty:2,mark:'⌖'},
{name:'Puška',type:'Zbraň',desc:'Trvalé vybavení. Dosah útoku 3.',kind:'weapon',range:3,qty:2,mark:'⌖'},
{name:'Automatická pistole',type:'Zbraň',desc:'Trvalé vybavení. Dosah útoku 2.',kind:'weapon',range:2,qty:2,mark:'⌖'},
{name:'Lovecká puška',type:'Zbraň',desc:'Trvalé vybavení. Dosah útoku 4.',kind:'weapon',range:4,qty:2,mark:'⌖'},
{name:'Neprůstřelná vesta',type:'Vybavení',desc:'První útok proti tobě v každém kole je zrušen.',kind:'vest',qty:1,mark:'♜'},
{name:'Únikové auto',type:'Vybavení',desc:'Tvoje vzdálenost od ostatních se při útocích zvyšuje o 1.',kind:'car',qty:1,mark:'▰'},
{name:'Luxusní hodinky',type:'Vybavení',desc:'Na začátku tahu lízni kartu a jednu odhoď.',kind:'watch',qty:1,mark:'◷'},
{name:'Osobní strážce',type:'Vybavení',desc:'Jednou za kolo může zrušit jeden útok proti tobě.',kind:'guard',qty:1,mark:'♜'},
{name:'Trezor',type:'Vybavení',desc:'Na konci tahu můžeš mít jednu kartu navíc nad limit.',kind:'safe',qty:1,mark:'▣'},
{name:'Úplatek',type:'Taktika',desc:'Vezmi jednu náhodnou kartu z ruky vybraného hráče.',kind:'steal',qty:3,mark:'$'},
{name:'Výměna',type:'Taktika',desc:'Vyměň jednu náhodnou kartu z ruky s jiným hráčem.',kind:'swap',qty:3,mark:'⇄'},
{name:'Sabotáž',type:'Taktika',desc:'Vybraný hráč odhodí jednu náhodnou kartu.',kind:'discardTarget',qty:2,mark:'✕'},
{name:'Zásoby',type:'Taktika',desc:'Lízni si dvě karty.',kind:'draw2',qty:3,mark:'＋'},
{name:'Černý trh',type:'Taktika',desc:'Vezmi si vrchní kartu odhazovacího balíčku.',kind:'recycle',qty:2,mark:'♣'},
{name:'Dohoda',type:'Taktika',desc:'Vezmi jednu náhodnou kartu z ruky vybraného hráče.',kind:'gift',qty:2,mark:'✉'},
{name:'Příležitost',type:'Taktika',desc:'Odhodíš jednu kartu a lízneš si dvě nové.',kind:'tradeDraw',qty:3,mark:'✧'},
{name:'Spojenectví',type:'Taktika',desc:'Ty a vybraný hráč si líznete jednu kartu.',kind:'bothDraw',qty:2,mark:'♧'},
{name:'Druhá šance',type:'Speciální',desc:'Obnov si 1 život, maximálně do limitu postavy.',kind:'heal',qty:3,mark:'♥'},
{name:'Nouzové zásoby',type:'Speciální',desc:'Pokud máš nejvýše 2 životy, lízni si 3 karty.',kind:'lowDraw',qty:3,mark:'＋'},
{name:'Zrada',type:'Speciální',desc:'Vybraný hráč odhodí veškeré vybavení.',kind:'strip',qty:3,mark:'♠'},
{name:'Přeskupení',type:'Speciální',desc:'Vyměň jednu náhodnou kartu s hráčem po své levici.',kind:'leftSwap',qty:3,mark:'⇄'},
{name:'Výpadek proudu',type:'Událost',desc:'Všichni hráči odhodí jednu náhodnou kartu.',kind:'eventDiscard',qty:2,mark:'☾'},
{name:'Policejní razie',type:'Událost',desc:'Každý hráč odhodí jedno vybavení, pokud nějaké má.',kind:'eventGear',qty:2,mark:'⚑'},
{name:'Panika',type:'Událost',desc:'Všichni hráči si líznou jednu kartu.',kind:'eventDraw',qty:2,mark:'‼'},
{name:'Klid před bouří',type:'Událost',desc:'Do začátku tvého dalšího tahu nelze hrát útočné karty.',kind:'eventCalm',qty:2,mark:'☁'},
{name:'Černý pátek',type:'Událost',desc:'Všichni živí hráči obnoví 1 život, pokud mohou.',kind:'eventHeal',qty:2,mark:'♢'}
];

window.GAME_DATA={characters,roles,roleSets,cardDefs};
