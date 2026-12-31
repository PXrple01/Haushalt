// Je Familie: 6 gewöhnlich, 6 selten, 3 legendär (Flüche: 15). + am Ende des Namens = mehrfach nehmbar
export const FAM = [
['wolle','🧶','Wolle','Mehr und bessere Würfe',`
Volles Körbchen+|Sofort 3 Knäuel dazu.
Reservewolle+|Jedes Level beginnt mit 1 Knäuel mehr.
Dicke Wolle+|Dein Knäuel ist 15 % größer.
Straff gewickelt+|Das Knäuel fliegt 15 % schneller los.
Zweiter Versuch|Einmal pro Level: Trifft ein Wurf höchstens 2 Glöckchen, kommt das Knäuel zurück.
Langer Faden+|Die Ziellinie zeigt einen Abpraller weiter.
Jeder Dritte ein Riese|Jeder 3. Wurf ist ein Riesen-Knäuel.
Doppelwurf|Bei jedem 4. Wurf fliegen zwei Knäuel los.
Sparfuchs|Level mit höchstens 2 Würfen geschafft: 2 Knäuel dazu.
Wollvorrat+|Für je 5 übrige Knäuel gibt es 10 % mehr Punkte.
Bumerang|Einmal pro Level kommt ein verlorenes Knäuel von unten wieder hochgeflogen.
Alles auf eins|Mit deinem letzten Knäuel zählt alles dreifach.
Neun Leben|Einmal pro Lauf: Sind alle Knäuel weg, bekommst du 5 neue.
Zwillingswolle|Jeder Wurf besteht aus zwei Knäueln, kostet aber nur eins.
Goldener Faden|Ein Wurf mit 20 Treffern kostet nichts.`],
['haelften','✂️','Hälften','Teilen, teilen, teilen',`
Scharfe Kralle+|Das goldene Glöckchen teilt das Knäuel öfter (+15 %).
Große Hälften+|Hälften sind 20 % größer.
Flinke Hälften|Hälften starten mit mehr Schwung.
Halbe Sachen+|Treffer von Hälften bringen 25 % mehr Punkte.
Geschwister|Fallen beide Hälften ins Körbchen, gibt es 1 Knäuel extra.
Ausgefranst|Beim Teilen läuten alle Glöckchen direkt daneben.
Drei statt zwei|Das Knäuel zerfällt in drei Teile.
Rosa Schnitt|Das erste rosa Glöckchen jedes Wurfs teilt das Knäuel.
Wandschnitt|Der erste Abpraller an der Wand teilt das Knäuel.
Magnet-Hälften|Hälften werden leicht von rosa Glöckchen angezogen.
Wieder vereint|Berühren sich zwei Hälften, werden sie zum Riesen-Knäuel.
Halbzeit|Nach dem 10. Treffer eines Wurfs teilt sich das Knäuel.
Hälften von Hälften|Jede Hälfte teilt sich beim ersten rosa Glöckchen noch einmal.
Wollregen|Beim Teilen fallen 5 Mini-Knäuel von oben.
Kettenschnitt|Jedes goldene Glöckchen teilt alle Knäuel, die gerade fliegen.`],
['korb','🧺','Körbchen','Fangen zahlt sich aus',`
Breites Körbchen+|Das Körbchen ist 15 % breiter.
Gemütliches Körbchen+|Das Körbchen fährt 15 % langsamer.
Finderlohn+|Jeder Fang bringt 500 Punkte.
Weiches Kissen|Beim Fangen zählen die letzten 3 Treffer noch einmal.
Fanglaune+|Nach einem Fang bringt der nächste Wurf 30 % mehr.
Hoher Rand|Knäuel, die den Korbrand berühren, fallen hinein.
Zwei Körbchen|Ein zweites, kleines Körbchen fährt mit.
Fangserie|Jeder Fang hintereinander zählt mehr: 500, 1.000, 1.500 …
Trampolin|Einmal pro Wurf springt das Knäuel aus dem Körbchen wieder hoch und du behältst es trotzdem.
Magnetkorb|Das Körbchen zieht Knäuel leicht an.
Goldkörbchen|Alle 5 Fänge wird ein blaues Glöckchen golden, bis zum Levelende.
Ausgeruht|Nach 3 Fängen im Level bleibt das Körbchen für einen Wurf stehen.
Doppelter Boden|Ein Fang bringt 2 Knäuel zurück (höchstens 3-mal pro Level).
Mitdenkendes Körbchen|Das Körbchen fährt dem untersten Knäuel hinterher.
Fass ohne Boden|Jeder Fang erhöht deine Punkte bis zum Laufende um 2 %.`],
['gold','🐟','Goldfisch','Mehr Überraschungen',`
Goldnase|Die Ziellinie zeigt, was das goldene Glöckchen diesmal bringt.
Fischhunger+|Goldene Glöckchen bringen 50 % mehr Punkte.
Glänzendes Fell+|Mit 25 % Chance gibt es ein zweites goldenes Glöckchen.
Fischgräte|Gold getroffen: Das nächste rosa Glöckchen zählt doppelt.
Tiefer Teich|Goldene Glöckchen liegen öfter in der Mitte.
Leckerli+|Gold bringt mit 20 % Chance 1 Knäuel extra.
Zwei Fische|Immer zwei goldene Glöckchen pro Wurf.
Fischschwarm|Gold getroffen: 3 blaue Glöckchen daneben werden golden, nur für Punkte.
Wunschfisch|Einmal pro Level suchst du die Überraschung selbst aus.
Goldstaub|Glöckchen neben dem goldenen zählen doppelt.
Angelschnur|Das goldene Glöckchen zieht nahe Knäuel an.
Geduldiger Angler|Pro Wurf ohne Gold wird das nächste Gold 50 % mehr wert.
Alles auf einmal|Gold gibt alle drei Überraschungen zusammen.
König Midas|Jedes 10. Glöckchen eines Wurfs wird im Moment des Treffers golden.
Goldener Regen|Alle 8 Würfe sind für einen Wurf alle blauen Glöckchen golden.`],
['rosa','🌸','Rosa','Schneller durchs Level',`
Rosa Brille|Die Ziellinie rastet leicht bei rosa Glöckchen ein.
Rosarot+|Rosa Glöckchen bringen 30 % mehr Punkte.
Kleiner Vorsprung+|1 rosa Glöckchen ist am Levelanfang schon geläutet.
Herzklopfen|3 rosa in einem Wurf: 1 Knäuel zurück.
Echo+|Rosa Glöckchen läuten mit 20 % Chance ein zweites Mal für Punkte.
Schnelles Herz|Der Multiplikator startet jedes Level bei ×2.
Ansteckend|Ein rosa Glöckchen läutet das nächste rosa mit, wenn es nah ist.
Liebesbrief|Das erste rosa Glöckchen eines Levels zählt fünffach.
Rosa Welle|Alle 5 rosa Treffer läutet eine Welle die ganze Reihe.
Seelenverwandt|Zwei rosa Glöckchen sind verbunden: Eins getroffen, beide läuten.
Endspurt|Sind nur noch 2 rosa übrig, werden sie doppelt so groß.
Volle Punktzahl|Bei ×10 kann der Multiplikator bis ×15 weitersteigen.
Liebe auf den ersten Blick|Der erste Wurf jedes Levels fliegt durch blaue Glöckchen hindurch und läutet sie trotzdem.
Rosa Lawine|Jedes rosa Glöckchen läutet das nächstgelegene Glöckchen mit.
Großes Finale|Das letzte rosa Glöckchen läutet alles, was noch hängt.`],
['blau','🔔','Blau','Viele kleine Treffer',`
Glockenspiel+|Blaue Glöckchen bringen 10 Punkte mehr.
Dichter Wald+|In jedem Level hängen 4 blaue Glöckchen mehr.
Tonleiter|Jeder Treffer eines Wurfs bringt 1 Punkt mehr als der davor.
Aufwärmen|Ab dem 8. Treffer eines Wurfs zählt Blau doppelt.
Klangteppich+|Die Kaskade gibt es schon 2 Treffer früher.
Blauer Montag|Der erste Wurf im Level zählt für Blau dreifach.
Nachhall|Geläutete blaue Glöckchen können einmal nachgeläutet werden.
Kombo-Fieber|Ab 15 Treffern brennt das Knäuel und alles zählt doppelt.
Blau wird Rosa|Ab 12 Treffern im Wurf zählt ein blaues Glöckchen wie ein rosa.
Glockenturm|Alle 100 blauen Treffer: 1 Knäuel.
Orchester|5 blaue Treffer in 1 Sekunde: 500 Punkte.
Hausputz|Ist das Feld komplett leer, gibt es 5.000 Punkte und 1 Knäuel.
Perpetuum|Blaue Glöckchen kommen nach jedem Wurf einmal wieder.
Blaues Wunder|Blaue Glöckchen zählen so viel wie der Multiplikator hoch zwei.
Unendliche Melodie|Der Multiplikator steigt auch durch je 10 blaue Treffer in einem Wurf.`],
['knall','💥','Knall','Explosionen und Ketten',`
Knallerbse+|Jedes Level hat 1 Bomben-Glöckchen. Es läutet alles ringsum.
Mehr Wumms+|Explosionen reichen 20 % weiter.
Lauter Knall+|Von Explosionen geläutete Glöckchen bringen 30 % mehr.
Zündschnur|Bomben werden auf der Ziellinie markiert.
Druckwelle|Explosionen schubsen Knäuel wieder nach oben.
Knallbonbon|Bomben bringen mit 25 % Chance 1 Knäuel.
Kettenreaktion|Eine Explosion zündet andere Bomben an.
Funkenflug|Nach einer Explosion fliegen 4 Funken, jeder läutet ein Glöckchen.
Knallharter Dritter|Der 3. Treffer jedes Wurfs explodiert.
Feuerwerk|Fünf Explosionen in einem Wurf: 3.000 Punkte.
Wandknaller|Trifft das Knäuel mit Tempo die Wand, gibt es eine kleine Explosion.
Bombenbastler|Alle 6 Würfe wird ein blaues Glöckchen zur Bombe.
Rosa Knall|Jedes rosa Glöckchen explodiert.
Silvester|Der letzte Treffer jedes Wurfs löst drei zufällige Explosionen aus.
Großer Knall|Einmal pro Level: Doppelt tippen, und das Knäuel sprengt das halbe Feld.`],
['physik','🌀','Schwung','Das Knäuel fliegt anders',`
Flummi+|Das Knäuel prallt 10 % stärker ab.
Federleicht+|Das Knäuel fällt 10 % langsamer.
Gummiwände|An den Wänden geht kein Schwung verloren.
Rückenwind|Tippen während des Flugs schubst das Knäuel einmal leicht zur Seite.
Hoch hinaus|Der erste Abpraller jedes Wurfs geht immer nach oben.
Anti-Klemme|Hängt das Knäuel fest, läuten alle Glöckchen daneben.
Bodenhüpfer|Einmal pro Wurf prallt das Knäuel vom unteren Rand ab.
Durch die Wand|Links raus heißt rechts wieder rein.
Zeitlupe|Halte den Finger gedrückt: Der Flug wird kurz langsamer.
Katzenpfote|Einmal pro Wurf gibst du dem Knäuel mit einem Wisch eine neue Richtung.
Umlaufbahn|Um rosa Glöckchen macht das Knäuel öfter noch eine Runde.
Windkanal|In der Mitte weht ein Aufwind und hält Knäuel länger oben.
Schwerelos|Die ersten 2 Sekunden jedes Wurfs gibt es keine Schwerkraft.
Kopfüber|Unten angekommen fällt das Knäuel einmal nach oben zurück.
Geisterwolle|Die ersten 5 Glöckchen werden geläutet, ohne das Knäuel abzulenken.`],
['oscar','🐾','Oscar hilft','Der Kater greift ein',`
Rettungspfote+|Mit 15 % Chance rettet Oscar ein verlorenes Knäuel.
Gute Nase+|Truhen zeigen öfter seltene Fähigkeiten.
Neugierig|Einmal pro Truhe zusätzlich neu würfeln.
Fischvorrat+|Du verdienst 20 % mehr Fische für Oscars Laden.
Guter Laune|Nach 3 guten Würfen hintereinander läutet Oscar ein rosa Glöckchen.
Schnurren|Ein Wurf ohne rosa Treffer gibt trotzdem 300 Punkte.
Vier zur Wahl|Truhen zeigen vier statt drei Fähigkeiten.
Zoomies|Alle 7 Würfe rennt Oscar durchs Feld und läutet eine Reihe.
Jagdtrieb|Oscar schnappt sich pro Level das unterste rosa Glöckchen.
Kiki hilft mit|Kiki wirft alle 5 Würfe ein eigenes Knäuel dazu.
Mittagsschlaf|Übersprungene Truhen bringen 4 Knäuel.
Sammler|Für je 3 Fähigkeiten einer Familie: 10 % mehr Punkte.
Zwei auf einmal|Aus jeder Boss-Truhe nimmst du zwei Fähigkeiten.
Doppelgänger|Verdoppelt sofort eine deiner Fähigkeiten. Du suchst aus.
Kater-Chaos|Zu Beginn jedes Levels bekommst du eine zufällige Fähigkeit für dieses Level.`],
['fluch','🌙','Flüche','Stark, aber mit Haken',`
Gierige Pfoten|Alle Punkte doppelt, aber das Körbchen ist nur halb so breit.
Blindflug|Riesen-Knäuel bei jedem Wurf, aber keine Ziellinie.
Kein Körbchen|Kein Körbchen mehr, dafür 3 Knäuel pro Level extra.
Schwarze Katze|Goldene Glöckchen wirken doppelt. Jedes dritte ist eine Niete.
Eiliger Kater|Nur 3 Sekunden zum Zielen, dafür dreifache Kaskaden-Punkte.
Schwere Wolle|Das Knäuel fällt schneller, läutet aber alles im Umkreis mit.
Glasknäuel|Fünffache Punkte, bis dir ein Knäuel verloren geht. Danach in diesem Level nur noch halbe.
Spiegelwelt|Links und rechts sind vertauscht, Rosa zählt doppelt.
Hungrige Truhe|Jede Truhe kostet 2 Knäuel, enthält aber immer etwas Seltenes.
Wackelpfote|Jeder Wurf geht ein bisschen daneben, dafür sind es immer zwei Knäuel.
Pakt mit dem Mond|Sofort eine legendäre Fähigkeit, aber jedes Level hat 2 rosa Glöckchen mehr.
Alles oder nichts|Pro Level nur 3 Würfe, dafür alle Punkte vierfach.
Vergesslich|Alle 10 Level verschwindet eine zufällige Fähigkeit, dafür kommen zwei neue.
Sturmwarnung|Es weht immer Wind. Jede Wandberührung bringt 200 Punkte.
Letzter Faden|Du hast nie mehr als 5 Knäuel. Jeder Treffer zählt dreifach.`]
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
