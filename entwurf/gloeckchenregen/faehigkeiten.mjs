// Glöckchenregen (Roguelike): 125 Fähigkeiten. Zeile: Seltenheit|Name|Wirkung
// g gewöhnlich, s selten, l legendär, f verflucht. + am Ende des Namens = mehrfach nehmbar
export const FAM = [
['wolle','🧶','Wolle','Mehr und bessere Würfe',`
g|Extra-Wolle+|Sofort 3 Knäuel dazu.
g|Reservewolle+|Jedes Level beginnt mit 1 Knäuel mehr.
g|Dicke Wolle+|Dein Knäuel ist 15 % größer.
g|Zweiter Versuch|Einmal pro Level: Trifft ein Wurf höchstens 2 Glöckchen, kommt das Knäuel zurück.
g|Langer Faden+|Die Ziellinie zeigt einen Abpraller weiter.
s|Jeder Dritte ein Riese|Jeder 3. Wurf ist ein Riesen-Knäuel.
s|Sparfuchs|Level mit einem einzigen Wurf geschafft: 2 Knäuel dazu.
s|Wollvorrat+|Für je 5 übrige Knäuel gibt es 10 % mehr Punkte.
s|Alles auf eins|Mit deinem letzten Knäuel zählt alles dreifach.
l|Neun Leben|Einmal pro Lauf: Sind alle Knäuel weg, bekommst du 5 neue.
l|Zwillingswolle|Jeder Wurf besteht aus zwei Knäueln, kostet aber nur eins.
l|Goldener Faden|Ein Wurf mit 20 Treffern kostet nichts.`],
['haelften','✂️','Hälften','Teilen, teilen, teilen',`
g|Scharfe Kralle+|Das goldene Glöckchen teilt das Knäuel öfter (+15 %).
g|Große Hälften+|Hälften sind 20 % größer.
g|Halbe Sachen+|Treffer von Hälften bringen 25 % mehr Punkte.
g|Geschwister|Fallen beide Hälften ins Körbchen, gibt es 1 Knäuel extra.
g|Ausgefranst|Beim Teilen läuten alle Glöckchen direkt daneben.
s|Drei statt zwei|Das Knäuel zerfällt in drei Teile.
s|Rosa Schnitt|Das erste rosa Glöckchen jedes Wurfs teilt das Knäuel.
s|Wandschnitt|Der erste Abpraller an der Wand teilt das Knäuel.
s|Magnet-Hälften|Hälften werden leicht von rosa Glöckchen angezogen.
s|Wieder vereint|Berühren sich zwei Hälften, werden sie zum Riesen-Knäuel und alles zählt doppelt.
s|Halbzeit|Nach dem 10. Treffer eines Wurfs teilt sich das Knäuel.
l|Hälften von Hälften|Jede Hälfte teilt sich beim ersten rosa Glöckchen noch einmal.
l|Wollregen|Beim Teilen fallen 5 Mini-Knäuel von oben.
l|Kettenschnitt|Jedes goldene Glöckchen teilt alle Knäuel, die gerade fliegen.`],
['korb','🧺','Körbchen','Fangen zahlt sich aus',`
g|Breites Körbchen+|Das Körbchen ist 15 % breiter.
g|Gemütliches Körbchen+|Das Körbchen fährt 15 % langsamer.
g|Fanglaune+|Nach einem Fang bringt der nächste Wurf 30 % mehr.
s|Zwei Körbchen|Ein zweites, kleines Körbchen fährt mit.
s|Fangserie|Jeder Fang hintereinander zählt mehr: 500, 1.000, 1.500 …
s|Trampolin|Einmal pro Wurf springt das Knäuel aus dem Körbchen wieder hoch und du behältst es trotzdem.
s|Magnetkorb|Das Körbchen zieht Knäuel leicht an.
l|Doppelter Boden|Ein Fang bringt 2 Knäuel zurück (höchstens 3-mal pro Level).
l|Mitdenkendes Körbchen|Das Körbchen fährt dem untersten Knäuel hinterher.
l|Fass ohne Boden|Jeder Fang erhöht deine Punkte bis zum Laufende um 2 %.`],
['gold','🐟','Goldfisch','Mehr Überraschungen',`
g|Fischhunger+|Goldene Glöckchen bringen 50 % mehr Punkte.
g|Glänzendes Fell+|Mit 25 % Chance gibt es ein zweites goldenes Glöckchen.
g|Fischgräte|Gold getroffen: Das nächste rosa Glöckchen zählt doppelt.
g|Leckerli+|Gold bringt mit 20 % Chance 1 Knäuel extra.
s|Zwei Fische|Immer zwei goldene Glöckchen pro Wurf.
s|Fischschwarm|Gold getroffen: 3 blaue Glöckchen daneben werden golden, nur für Punkte.
s|Wunschfisch|Einmal pro Level suchst du die Überraschung selbst aus.
s|Goldstaub|Glöckchen neben dem goldenen zählen doppelt.
s|Angelschnur|Das goldene Glöckchen zieht nahe Knäuel an.
s|Geduldiger Angler|Pro Wurf ohne Gold wird das nächste Gold 50 % mehr wert.
l|Alles auf einmal|Gold gibt alle drei Überraschungen zusammen.
l|König Midas|Jedes 10. Glöckchen eines Wurfs wird im Moment des Treffers golden.
l|Goldener Regen|Alle 8 Würfe sind für einen Wurf alle blauen Glöckchen golden.`],
['rosa','🌸','Rosa','Schneller durchs Level',`
g|Rosarot+|Rosa Glöckchen bringen 30 % mehr Punkte.
g|Kleiner Vorsprung+|1 rosa Glöckchen ist am Levelanfang schon geläutet (höchstens 3-mal).
g|Herzklopfen|5 rosa in einem Wurf: 1 Knäuel zurück.
g|Echo+|Rosa Glöckchen läuten mit 20 % Chance ein zweites Mal für Punkte.
g|Schnelles Herz|Der Multiplikator startet jedes Level bei ×2.
s|Liebesbrief|Das erste rosa Glöckchen eines Levels zählt fünffach.
s|Rosa Welle|Alle 5 rosa Treffer läutet eine Welle die ganze Reihe.
s|Seelenverwandt|Zwei rosa Glöckchen sind verbunden: Eins getroffen, beide läuten.
s|Endspurt|Sind nur noch 2 rosa übrig, werden sie doppelt so groß.
s|Volle Punktzahl|Bei ×10 kann der Multiplikator bis ×15 weitersteigen.
l|Rosa Lawine|Jedes rosa Glöckchen läutet das nächstgelegene Glöckchen mit.
l|Großes Finale|Das letzte rosa Glöckchen läutet alles, was noch hängt.`],
['blau','🔔','Blau','Viele kleine Treffer',`
g|Glockenspiel+|Blaue Glöckchen bringen 10 Punkte mehr.
g|Dichter Wald+|In jedem Level hängen 4 blaue Glöckchen mehr.
g|Klangteppich+|Die Kaskade gibt es schon 2 Treffer früher.
g|Blauer Montag|Der erste Wurf im Level zählt für Blau dreifach.
s|Nachhall|Geläutete blaue Glöckchen können einmal nachgeläutet werden.
s|Kombo-Fieber|Ab 15 Treffern brennt das Knäuel und alles zählt doppelt.
s|Blau wird Rosa|Ab 12 Treffern im Wurf zählt ein blaues Glöckchen wie ein rosa.
s|Glockenturm|Alle 100 blauen Treffer: 1 Knäuel.
s|Orchester|5 blaue Treffer in 1 Sekunde: 500 Punkte.
s|Hausputz|Hängen am Levelende höchstens 5 Glöckchen, gibt es 5.000 Punkte und 1 Knäuel.
l|Perpetuum|Blaue Glöckchen kommen nach jedem Wurf einmal wieder.
l|Blaues Wunder|Blaue Glöckchen zählen so viel wie rosa.
l|Unendliche Melodie|Ab dem 10. Treffer eines Wurfs steigt der Multiplikator mit jedem Treffer.`],
['knall','💥','Knall','Explosionen und Ketten',`
g|Knallerbse+|Jedes Level hat 1 Bomben-Glöckchen. Es läutet alles ringsum.
g|Mehr Wumms+|Explosionen reichen 20 % weiter.
g|Lauter Knall+|Von Explosionen geläutete Glöckchen bringen 30 % mehr.
g|Druckwelle|Explosionen schubsen Knäuel wieder nach oben.
g|Knallbonbon|Bomben bringen mit 25 % Chance 1 Knäuel.
s|Kettenreaktion|Eine Explosion zündet andere Bomben an.
s|Funkenflug|Nach einer Explosion fliegen 4 Funken, jeder läutet ein Glöckchen.
s|Knallharter Dritter|Der 3. Treffer jedes Wurfs explodiert.
s|Feuerwerk|Fünf Explosionen in einem Wurf: 3.000 Punkte.
s|Wandknaller|Trifft das Knäuel mit Tempo die Wand, gibt es eine kleine Explosion.
l|Rosa Knall|Jedes rosa Glöckchen explodiert.
l|Silvester|Der letzte Treffer jedes Wurfs löst drei zufällige Explosionen aus.
l|Großer Knall|Einmal pro Level: Doppelt tippen, und das Knäuel sprengt das halbe Feld.`],
['physik','🌀','Schwung','Das Knäuel fliegt anders',`
g|Flummi+|Das Knäuel prallt 10 % stärker ab.
g|Federleicht+|Das Knäuel fällt 10 % langsamer.
g|Hoch hinaus|Der erste Abpraller jedes Wurfs geht immer nach oben.
s|Bodenhüpfer|Einmal pro Wurf prallt das Knäuel vom unteren Rand ab.
s|Durch die Wand|Links raus heißt rechts wieder rein.
s|Zeitlupe|Halte den Finger gedrückt: Der Flug wird kurz langsamer.
s|Katzenpfote|Einmal pro Wurf gibst du dem Knäuel mit einem Wisch eine neue Richtung.
s|Windkanal|In der Mitte weht ein Aufwind und hält Knäuel länger oben.
l|Schwerelos|Die ersten 2 Sekunden jedes Wurfs gibt es keine Schwerkraft.
l|Kopfüber|Unten angekommen fällt das Knäuel einmal nach oben zurück.
l|Geisterwolle|Die ersten 5 Glöckchen werden geläutet, ohne das Knäuel abzulenken.`],
['oscar','🐾','Oscar hilft','Der Kater greift ein',`
g|Rettungspfote+|Mit 15 % Chance rettet Oscar ein verlorenes Knäuel.
g|Gute Nase+|Truhen zeigen öfter seltene Fähigkeiten.
g|Neugierig|Einmal pro Truhe zusätzlich neu würfeln.
g|Fischvorrat+|Du verdienst 20 % mehr Fische für Oscars Laden.
g|Gute Laune|Nach 3 Würfen hintereinander mit mindestens 5 Treffern läutet Oscar ein rosa Glöckchen.
s|Vier zur Wahl|Truhen zeigen vier statt drei Fähigkeiten.
s|Zoomies|Alle 7 Würfe rennt Oscar durchs Feld und läutet eine Reihe.
s|Kiki hilft mit|Kiki wirft alle 5 Würfe ein eigenes Knäuel dazu.
s|Mittagsschlaf|Übersprungene Truhen bringen 4 Knäuel.
l|Zwei auf einmal|Aus jeder Boss-Truhe nimmst du zwei Fähigkeiten.
l|Doppelgänger|Verdoppelt sofort eine deiner Fähigkeiten. Du suchst aus.
l|Kater-Chaos|Zu Beginn jedes Levels bekommst du eine zufällige Fähigkeit für dieses Level.`],
['fluch','🌙','Flüche','Stark, aber mit Haken',`
f|Gierige Pfoten|Alle Punkte doppelt, aber das Körbchen ist nur halb so breit.
f|Blindflug|Riesen-Knäuel bei jedem Wurf, aber keine Ziellinie.
f|Kein Körbchen|Kein Körbchen mehr, dafür 3 Knäuel pro Level extra.
f|Schwarze Katze|Goldene Glöckchen wirken doppelt. Jedes dritte ist eine Niete.
f|Eiliger Kater|Nur 3 Sekunden zum Zielen, dafür dreifache Kaskaden-Punkte.
f|Schwere Wolle|Das Knäuel fällt schneller, läutet aber alles im Umkreis mit.
f|Glasknäuel|Fünffache Punkte, bis dir ein Knäuel verloren geht. Danach in diesem Level nur noch halbe.
f|Spiegelwelt|Links und rechts sind vertauscht, Rosa zählt doppelt.
f|Hungrige Truhe|Jede Truhe kostet 2 Knäuel, enthält aber immer etwas Seltenes.
f|Wackelpfote|Jeder Wurf geht ein bisschen daneben, dafür sind es immer zwei Knäuel.
f|Pakt mit dem Mond|Sofort eine legendäre Fähigkeit, aber jedes Level hat 2 rosa Glöckchen mehr.
f|Alles oder nichts|Pro Level nur 5 Würfe, dafür alle Punkte vierfach.
f|Vergesslich|Alle 10 Level verschwindet eine zufällige Fähigkeit, dafür kommen zwei neue.
f|Sturmwarnung|Es weht immer Wind. Jede Wandberührung bringt 200 Punkte.
f|Letzter Faden|Du hast nie mehr als 5 Knäuel. Jeder Treffer zählt dreifach.`]
];
export const FUS=[['Hälften von Hälften','Zwei Fische','Fischteich','Goldene Glöckchen teilen alle Knäuel und lassen neue Goldfische erscheinen.'],['Rosa Knall','Kettenreaktion','Herzfeuerwerk','Rosa Explosionen zünden sich quer übers ganze Feld an.'],['Zwei Körbchen','Trampolin','Pingpong','Die Knäuel springen zwischen beiden Körbchen hin und her und sammeln dabei Punkte.'],['Schwerelos','Geisterwolle','Mondspaziergang','Das Knäuel schwebt durchs Feld und läutet alles, was es berührt.'],['Glockenspiel','Nachhall','Kirchturm','Blaue Glöckchen läuten bis zu dreimal, jedes Mal lauter und mehr wert.'],['Zoomies','Kiki hilft mit','Katzenparty','Oscar und Kiki rennen zusammen los und läuten zwei Reihen.'],['Jeder Dritte ein Riese','Schwere Wolle','Abrissbirne','Riesen-Knäuel fegen Glöckchen weg, ohne langsamer zu werden.'],['Alles auf eins','Neun Leben','Stehaufkater','Du hast immer „das letzte Knäuel“, solange du höchstens 3 übrig hast.'],['Windkanal','Federleicht','Pusteblume','Knäuel bleiben viel länger oben und treiben zu rosa Glöckchen.'],['Fangserie','Magnetkorb','Sammelwut','Die Fangserie reißt erst nach zwei verlorenen Knäueln ab.']];
export const LIST=[
['Welten','Alle 10 Level wechselt die Welt, mit eigenem Aussehen und eigener Regel. Die Reihenfolge ist jedes Mal anders.',['Wohnzimmer: ganz normal','Dachgarten: Seitenwind','Unterwasser: alles langsamer, Blasen heben Knäuel','Mond: wenig Schwerkraft','Uhrwerk: Glöckchen drehen sich auf Zahnrädern','Weihnachtsmarkt: vereiste Glöckchen brauchen 2 Treffer','Süßigkeitenland: klebrige und federnde Glöckchen','Geisterschloss: Glöckchen tauchen auf und verschwinden']],
['Bosse','Alle 10 Level einer. Zwei Level vorher siehst du, wer kommt.',['Der Staubsauger: zieht Knäuel zur Seite','Die Gurke: Oscar erschrickt und wirft krumm','Das Wassermonster: das Körbchen ist weg','Der Wecker: nur 60 Sekunden Zeit','Die Nachbarskatze: klaut goldene Glöckchen','Der Spiegel: alles vertauscht','Der Tierarzt: nur 4 Knäuel, egal wie viele du hast','Die Mottenbande: frisst Glöckchen auf','Der Riesen-Wollberg: ein Glöckchen mit 25 Lebenspunkten','Der Rote Punkt: nur das markierte rosa Glöckchen zählt']],
['Besondere Glöckchen','Kommen nach und nach dazu.',['Bombe: läutet alles ringsum','Eis: braucht 2 Treffer','Wanderer: fährt hin und her','Regenbogen: selten, zahlt den Jackpot-Topf aus','Schlüssel: öffnet eine Extra-Truhe','Portal: hier rein, dort raus','Feder: schießt das Knäuel hoch','Geschenk: Fische für den Laden','Mond: nur nach 22 Uhr','Stein: läutet nie, steht nur im Weg']],
['Zwischenstopps','Statt nur Truhen: Nach jedem 2. Level wählst du zwischen zwei Wegen.',['Truhe: 1 von 3 Fähigkeiten','Oscars Laden: mit Fischen kaufen, was du brauchst','Fragezeichen: kleine Geschichte mit Entscheidung, z. B. „Oscar findet eine offene Dose …“','Bastelecke: eine Fähigkeit verbessern oder zwei verschmelzen','Schwerer Weg: ein härteres Level, dafür eine seltene Truhe','Kuschelpause: 4 Knäuel, sonst nichts']],
['Startknäuel','Vor dem Lauf suchst du eins aus, jedes spielt sich anders. Anfangs nur das erste, der Rest wird freigespielt.',['Normale Wolle: ausgewogen','Filzkugel: klein und schnell','Bommel: groß und langsam','Glitzerwolle: mehr Gold, weniger Knäuel','Schwarze Wolle: beginnt mit einem Fluch und einer seltenen Fähigkeit','Doppelfaden: beginnt schon geteilt']],
['Für ganz lange','Damit es auch nach Monaten noch etwas gibt.',['Sammelbuch: zeigt entdeckte Fähigkeiten, Verschmelzungen und Bosse','Freischalten: Start mit 50 Fähigkeiten, die anderen 100 durch Ziele','10 Pfoten-Stufen: Wer einen Lauf bis Level 30 schafft, schaltet die nächste, schwerere Stufe frei','Erfolge mit neuen Teilen für Oscars Kleiderschrank']],
['Zu zweit','Das Beste am Duell.',['Lauf des Tages: Ihr bekommt beide genau denselben Lauf, mit denselben Leveln und Truhen. Wer kommt weiter?','Geister-Marke: Du siehst, bis wohin der andere heute kam','Am Ende seht ihr die Fähigkeiten des anderen']]];

// Alle Fähigkeiten als Liste: { n Name, d Wirkung, k Familie, fam Familienname, r 0–3, st stapelbar }
export const ALL = FAM.flatMap(([k, , fam, , t]) => t.trim().split('\n').map((l) => { const [r, n, d] = l.split('|'); return { n: n.replace(/\+$/, ''), d, k, fam, r: 'gslf'.indexOf(r), st: n.endsWith('+') }; }));
