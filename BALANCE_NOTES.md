# MAFIA: UNDERWORLD — první návrh vyvážení v0.9

Toto je výchozí testovací sada. Skutečné vyvážení lze potvrdit až po odehrání více partií s lidmi a vyhodnocení četnosti vítězství, délky hry, počtu zásahů a úspěšnosti obrany.

## Balíček

| Kategorie | Počet | Záměr |
|---|---:|---|
| Útok | 18 | Útok je hlavní způsob, jak vyvíjet tlak; stále platí nejvýše jeden přímý útok za tah. |
| Obrana | 15 | Obrana má být dost častá, aby útok nebyl automaticky ztrátou života. |
| Zbraně | 9 | Dosah je silný efekt, proto jsou zbraně méně časté a nejlepší dosah má nízký počet kopií. |
| Vybavení | 8 | Trvalé obranné a ekonomické výhody jsou vzácné. |
| Taktika | 16 | Užitečné možnosti práce s kartami a soupeři, ale omezené množství krádeží. |
| Speciální | 8 | Léčení a silné efekty jsou omezené. |
| Události | 6 | Globální efekty jsou vzácné, aby nepřebíjely rozhodování hráčů. |
| **Celkem** | **80** | Testovací balíček. |

### Klíčové limity karet

- Nejvýše jedna přímá útočná karta za tah.
- Obranné karty se hrají pouze v reakci na útok.
- Zbraň určuje dosah; bez zbraně je dosah 1.
- Vybavení stejného typu nelze vrstvit; nová zbraň nahradí starou.
- Černý trh bere vrchní kartu odhazovacího balíčku ještě před odhozením Černého trhu.
- Limit ruky na konci tahu odpovídá aktuálním životům; Trezor přidává jednu kartu.

## Schopnosti postav

| Postava | První návrh limitu / síly |
|---|---|
| Isabella Moretti | 1× za tah: odhodí 1 kartu, lízne 2. |
| Nico Ferraro | 1× za kolo: zjistí jednu náhodnou kartu z ruky hráče. Informace je soukromá. |
| Elena Rossi | 1× za tah: vymění kartu z ruky za jednu novou z balíčku. |
| Paolo Vitale | Pasivně +1 karta při začátku tahu, pokud má nejvýše 2 karty. |
| Lucia Bellini | 1× za kolo zruší efekt taktické karty, která ji přímo cílí. |
| Bruno Costa | 1× za tah: odhodí 1 a lízne 1. |
| Vera Conti | 1× za tah: vezme náhodnou kartu hráči s alespoň 4 kartami. |
| Alberto Marino | 1× za hru přežije zásah, který by ho vyřadil, na 1 životě. |
| Vittorio Romano | 1× za tah: po zahrání jiné karty si lízne 1. |
| Marco Russo | 1× za kolo může převzít útok mířený na jiného hráče. |
| Thomas Reed | Pasivně +1 karta při začátku tahu, pokud má nejvýše 2 karty. |
| Giuseppe Moretti | 1× za tah: odhodí 1 kartu a lízne 1. |
| Daniel Brooks | 1× za kolo zruší efekt taktické karty, která ho přímo cílí. |
| Rosa Moretti | 1× za kolo si lízne 1 kartu, když jiný hráč ztratí život. |
| Samuel Cooper | 1× za tah: odhodí 1 kartu a obnoví 1 život. |
| Lorenzo De Luca | 1× za tah vymění náhodnou kartu s vybraným hráčem. |
| Frank Sullivan | Pasivně +1 karta při začátku tahu, pokud nemá obrannou kartu. |
| Catherine Walsh | Na začátku tahu lízne 1 navíc a 1 náhodnou odhodí. |
| Jack Malone | Při prvním vyřazení jiné postavy získá 1 kartu. |
| Edward Collins | 1× za tah nahlédne na 2 vrchní karty a vybere 1. |
| Salvatore Greco | Bez aktivní schopnosti; má 5 základních životů. |
| Antonio Bellucci | 1× za hru si lízne 2 karty. |
| Charles Bennett | Při přesně 2 životech 1× za tah odhodí 1 kartu a lízne 1. |
| Richard Hayes | Na začátku hry dostane 2 karty navíc. |

## Co je nutné sledovat při testování

1. Jestli mafie nevyhrává příliš často při 4–6 hráčích.
2. Jestli vyšetřovatelé mají dost informací a možností zaměřit Dona.
3. Jestli se partie nezasekává kvůli nedostatku obranných karet.
4. Jestli zbraně s dosahem 3–4 nezpůsobují příliš rychlé vyřazování.
5. Jestli postavy s 5 životy nejsou výrazně silnější než postavy se 3 životy.
6. Jestli krádeže a globální události neberou hráčům příliš mnoho kontroly.

Nedělat další nerfy/buffy pouze podle jedné partie. Zapisovat počet hráčů, vítězný tým, délku hry a vyřazené postavy alespoň z 10–20 partií.
