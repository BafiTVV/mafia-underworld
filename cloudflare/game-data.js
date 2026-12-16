const characters=[
['Isabella Moretti',3,'Obchodnice','Jednou za svůj tah může odhodit jednu kartu a líznout si dvě nové.'],['Nico Ferraro',3,'Informace','Jednou za kolo může zjistit jednu náhodnou kartu z ruky vybraného hráče.'],['Elena Rossi',3,'Štěstí','Jednou za svůj tah může vyměnit jednu kartu z ruky za vrchní kartu balíčku.'],['Paolo Vitale',3,'Prázdné kapsy','Na konci tahu si dobere 2 karty, pokud mu v ruce nezůstala žádná karta.'],['Lucia Bellini',3,'Rozptýlení','Může zrušit efekt karty, která ji přímo cílí; přímý útok tím nezruší.'],['Bruno Costa',3,'Hazard','Jednou za svůj tah může odhodit jednu kartu a líznout si jednu novou.'],['Vera Conti',3,'Kapsářka','Jednou za svůj tah může vzít náhodnou kartu hráči, který má alespoň 4 karty.'],['Alberto Marino',3,'Právník','Jednou za hru může při ztrátě posledního života zůstat na 1 životě.'],['Vittorio Romano',4,'Autorita','Jednou za svůj tah může dobrat jednu kartu, pokud předtím zahrál alespoň jednu kartu.'],['Marco Russo',4,'Ochránce','Jednou za kolo může převzít jeden útok mířený na jiného hráče.'],['Thomas Reed',4,'Vyšetřovatel','Na začátku tahu si lízne jednu kartu navíc, pokud má nejvýše 2 karty v ruce.'],['Giuseppe Moretti',4,'Účetní','Na konci svého tahu může odhodit jednu kartu a dobrat jednu novou.'],['Daniel Brooks',4,'Řidič','Jednou za kolo může uniknout efektu karty, která ho přímo cílí.'],['Rosa Moretti',4,'Matriarcha','Když jiný hráč ztratí život, může jednou za kolo dobrat jednu kartu.'],['Samuel Cooper',4,'Barman','Jednou za svůj tah může odhodit jednu kartu a obnovit si jeden život.'],['Lorenzo De Luca',4,'Vyjednavač','Jednou za svůj tah může nabídnout výměnu jedné karty s jiným hráčem.'],['Frank Sullivan',4,'Zbrojíř','Na začátku tahu si lízne jednu kartu navíc, pokud nemá obrannou kartu.'],['Catherine Walsh',4,'Organizátorka','Na začátku tahu si lízne jednu kartu navíc a následně jednu odhodí.'],['Jack Malone',4,'Tvrdý chlap','Při vyřazení jiné postavy může jednou za hru získat jednu kartu.'],['Edward Collins',4,'Novinář','Jednou za svůj tah může nahlédnout na vrchní dvě karty balíčku a zvolit si jednu.'],['Salvatore Greco',5,'Neústupný','Má 5 životů a nemá další aktivní schopnost.'],['Antonio Bellucci',4,'Zkušenosti','Jednou za hru si může dobrat dvě karty.'],['Charles Bennett',4,'Veterán','Když mu zbývají 2 životy, může jednou za tah odhodit kartu a dobrat novou.'],['Richard Hayes',4,'Boháč','Na začátku hry dostane dvě dodatečné karty.'],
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

const roles={Don:{team:'mafia',public:true},'Pravá ruka':{team:'mafia'},'Člen rodiny':{team:'mafia'},Detektiv:{team:'law'},Inspektor:{team:'law'},Informátor:{team:'law'},'Nájemný vrah':{team:'solo'}};
const roleSets={
4:['Don','Detektiv','Detektiv','Nájemný vrah'],
5:['Don','Pravá ruka','Detektiv','Detektiv','Nájemný vrah'],
6:['Don','Pravá ruka','Detektiv','Detektiv','Detektiv','Nájemný vrah'],
7:['Don','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Detektiv','Nájemný vrah'],
8:['Don','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Detektiv','Detektiv','Nájemný vrah'],
9:['Don','Člen rodiny','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Detektiv','Detektiv','Nájemný vrah'],
10:['Don','Člen rodiny','Člen rodiny','Člen rodiny','Detektiv','Detektiv','Detektiv','Detektiv','Nájemný vrah','Nájemný vrah']
};
const cardDefs=[
{name:'Poprava',type:'Útok',desc:'Zaútoč na hráče v dostřelu. Bez obrany ztratí 1 život. Běžně jednou za tah.',kind:'execution',qty:44,group:'brown',mark:'⚔'},
{name:'Výstřel ze zálohy',type:'Útok',desc:'Útok v dostřelu, který nelze zrušit trvalým vybavením.',kind:'ambush',qty:8,group:'brown',mark:'✦'},
{name:'Úhyb do stínu',type:'Obrana',desc:'Zruší jeden útok proti tobě.',kind:'dodge',qty:24,group:'brown',mark:'↗'},
{name:'Falešná stopa',type:'Obrana',desc:'Zruší útok proti tobě a útočník odhodí náhodnou kartu z ruky.',kind:'falseTrail',qty:4,group:'brown',mark:'♧'},
{name:'Podzemní doktor',type:'Léčení',desc:'Obnov 1 život; lze použít jako záchranu při pádu na 0, kromě posledních 2 hráčů.',kind:'heal',qty:10,group:'brown',mark:'♥'},
{name:'Výpalné',type:'Taktika',desc:'Hráč na vzdálenost 1 ti dá kartu z ruky, nebo ztratí 1 život.',kind:'extortion',qty:8,group:'brown',mark:'$'},
{name:'Žhářský útok',type:'Taktika',desc:'Znič jednu modrou kartu soupeře; pokud žádnou nemá, odhodí kartu z ruky.',kind:'arson',qty:8,group:'brown',mark:'♨'},
{name:'Vyřizování účtů',type:'Souboj',desc:'Oba tajně vyberete kartu; nižší hodnota prohrává a ztrácí 1 život.',kind:'settleScore',qty:6,group:'brown',mark:'♠'},
{name:'Praní peněz',type:'Taktika',desc:'Odhodíš 1 až 3 karty a dobereš stejný počet plus jednu kartu.',kind:'launder',qty:4,group:'brown',mark:'♦'},
{name:'Zátah policie',type:'Událost',desc:'Ostatní odhodí modrou kartu, nebo 2 karty z ruky; kdo nemůže, ztrácí 1 život.',kind:'raid',qty:4,group:'brown',mark:'⚑'},
{name:'Válka gangů',type:'Hromadný útok',desc:'Každý jiný hráč musí zahrát Popravu nebo Úhyb do stínu, jinak ztratí 1 život.',kind:'gangWar',qty:2,group:'brown',mark:'⚔'},
{name:'Hostina u Dona',type:'Léčení',desc:'Všichni živí hráči obnoví 1 život; ty si navíc dobereš kartu.',kind:'feast',qty:2,group:'brown',mark:'♜'},
{name:'Neprůstřelná limuzína',type:'Vybavení',desc:'Ostatní tě vidí o 1 dál. Jednou za kolo můžeš odhodit kartu a zrušit útok.',kind:'limousine',qty:4,group:'blue',mark:'▰'},
{name:'Zkorumpovaný polda',type:'Vybavení',desc:'Vylož před hráče kromě Dona. Na začátku tahu vynechá hraní karet, nebo ti dá náhodnou kartu.',kind:'corruptCop',qty:4,group:'blue',mark:'⚑'},
{name:'Falešný pas',type:'Vybavení',desc:'Jednorázově tě zachrání při ztrátě posledního života a ponechá tě na 1 životě.',kind:'fakePassport',qty:2,group:'blue',mark:'▣'},
{name:'Špeh v rodině',type:'Vybavení',desc:'Na začátku tahu můžeš prohlédnout 2 vrchní karty balíčku, nebo 2 karty soupeře.',kind:'familySpy',qty:2,group:'blue',mark:'◉'},
{name:'Tajná skrýš',type:'Vybavení',desc:'Na konci tahu můžeš schovat kartu z ruky a později si ji vzít zpět.',kind:'stash',qty:2,group:'blue',mark:'▤'},
{name:'Černá listina',type:'Vybavení',desc:'Vylož před soupeře. Všichni ho vidí o 1 blíž a jeho obrana stojí další kartu.',kind:'blacklist',qty:2,group:'blue',mark:'✕'},
{name:'Časovaná nálož v autě',type:'Vybavení',desc:'Na konci tahu přidej tiknutí a předej ji doleva. Po 3 tiknutích cíl ztratí 2 životy.',kind:'carBomb',qty:2,group:'blue',mark:'⌛'},
{name:'Consigliere',type:'Vybavení',desc:'Jednou za tah můžeš zahrát hnědou kartu z vrchu odhazovacího balíčku.',kind:'consigliere',qty:2,group:'blue',mark:'♣'},
{name:'Boxer a nůž',type:'Zbraň',desc:'Dostřel 1. Útok zblízka ignoruje modrou obranu; při vyřazení získáš karty z ruky cíle.',kind:'weaponKnife',range:1,qty:4,group:'weapon',mark:'†'},
{name:'Upilovaná brokovnice',type:'Zbraň',desc:'Dostřel 1. Při zásahu zvol 1 ztracený život, nebo odhození 2 karet cíle.',kind:'weaponSawed',range:1,qty:4,group:'weapon',mark:'⌖'},
{name:'Tommy Gun',type:'Zbraň',desc:'Dostřel 2. Můžeš hrát více Poprav; každá další stojí jednu kartu z ruky.',kind:'weaponTommy',range:2,qty:4,group:'weapon',mark:'▥'},
{name:'Lovecká karabina',type:'Zbraň',desc:'Dostřel 3. Ignoruje bonus vzdálenosti Neprůstřelné limuzíny.',kind:'weaponCarbine',range:3,qty:2,group:'weapon',mark:'⌖'},
{name:'Odstřelovací puška',type:'Zbraň',desc:'Dostřel 4. Pokud tento tah neútočíš jinak, výstřel způsobí 2 ztracené životy.',kind:'weaponSniper',range:4,qty:2,group:'weapon',mark:'◎'}
];
export { characters, roles, roleSets, cardDefs };
