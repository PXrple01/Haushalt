// Blind-Rangliste – die Begriffe der Alltagsthemen. Pro Runde werden zufällig einige gezogen.
const L = (s) => s.split(';').map((x) => x.trim()).filter(Boolean);

export const WORDS = {
  essen: { name: 'Lieblingsessen', items: L(`Pizza;Sushi;Döner;Spaghetti Bolognese;Lasagne;Burger;Schnitzel mit Pommes;Currywurst;Pfannkuchen;Kartoffelsuppe;
    Chili con Carne;Tacos;Ramen;Pad Thai;Grünes Curry;Käsespätzle;Rouladen mit Klößen;Fischstäbchen;Gyros;Flammkuchen;Raclette;Käsefondue;Kürbissuppe;
    Bratkartoffeln mit Spiegelei;Milchreis;Gulasch;Falafel;Dumplings;Risotto;Paella;Ofenkartoffel;Grillwürstchen;Frühlingsrollen;Kaiserschmarrn;Burrito;
    Poke Bowl;Spaghetti Carbonara;Penne Arrabbiata;Tortellini in Sahnesoße;Gnocchi;Maultaschen;Königsberger Klopse;Sauerbraten;Hähnchen süßsauer;
    Butter Chicken;Tikka Masala;Bibimbap;Bulgogi;Pho;Sommerrollen;Enchiladas;Quesadillas;Überbackene Nachos;Moussaka;Souvlaki;Börek;Lahmacun;Köfte;
    Shakshuka;Hummus mit Fladenbrot;Ratatouille;Quiche Lorraine;Croque Monsieur;Coq au Vin;Fish and Chips;Pierogi;Bratwurst mit Sauerkraut;
    Leberkäse mit Ei;Schweinebraten mit Knödel;Brathähnchen;Hühnersuppe;Linseneintopf;Erbsensuppe;Kartoffelpuffer mit Apfelmus;Spinat mit Ei;
    Pellkartoffeln mit Quark;Lachs aus dem Ofen;Gemüsepfanne;Gebratener Reis;Gebratene Nudeln;Teriyaki-Hähnchen;Katsu-Curry;Onigiri;Okonomiyaki;
    Steak mit Kräuterbutter;Spareribs;Pulled Pork;Mac and Cheese;Club Sandwich;Wraps;Kohlrouladen;Zwiebelkuchen;Dampfnudeln;Germknödel;Arme Ritter;
    Ofengemüse;Chili sin Carne;Tomatensuppe;Minestrone;Pilzpfanne mit Knödel;Fajitas;Thai-Suppe mit Kokos`) },
  suess: { name: 'Süßigkeiten', items: L(`Gummibärchen;Vollmilchschokolade;Zartbitterschokolade;Weiße Schokolade;Kinder Riegel;Kinder Bueno;Kinder Schokobons;
    Kinder Country;Twix;Snickers;Mars;Bounty;Milky Way;Kitkat;Lion;Duplo;Hanuta;Knoppers;Toffifee;Ferrero Rocher;Raffaello;Mon Chéri;Merci;Yogurette;
    Marzipanschokolade;Milka Alpenmilch;Milka mit Oreo;Goldbären;Colorado;Tropifrutti;Phantasia;Saure Zungen;Saure Schlangen;Weingummi-Frösche;
    Fruchtgummi-Erdbeeren;Lakritzschnecken;Salmiakpastillen;Colafläschchen;Maoam;Nimm2;Karamellbonbons;Mentos;Tic Tac;Center Shock;Brausepulver;
    Brausestäbchen;Esspapier;Lutscher;Kaugummi;Marshmallows;Schaumküsse;Smarties;M&Ms;Erdnuss-M&Ms;Skittles;Erdnussbutter-Cups;Oreos;Prinzenrolle;
    Pick Up;Butterkekse;Doppelkekse;Lebkuchen;Spekulatius;Dominosteine;Zimtsterne;Marzipankartoffeln;Schoko-Weihnachtsmann;Schoko-Osterhase;
    Zuckerwatte;Gebrannte Mandeln;Liebesapfel;Süßes Popcorn;Nutella vom Löffel;Nougat;Krokant;Schokofrüchte;Sahnebonbons;Rumkugeln;Mozartkugeln;
    Pralinen;After Eight;Gummischlangen;Schoko-Crossies;Kokosmakronen;Baiser;Mochi;Churros mit Schoko;Donuts;Macarons`) },
  snack: { name: 'Snacks fürs Sofa', items: L(`Paprikachips;Chips mit Salz;Sour-Cream-Chips;Salt-and-Vinegar-Chips;Erdnussflips;Salzstangen;Salzbrezeln;
    Nachos mit Käsesoße;Nachos mit Salsa;Salziges Popcorn;Süßes Popcorn;Studentenfutter;Weintrauben;Gemüsesticks mit Dip;Käsewürfel;Tortilla-Chips;
    Stapelchips;Cracker;Geröstete Erdnüsse;Cashews;Pistazien;Macadamia;Edamame;Reiswaffeln;Mini-Salamis;Oliven;Apfelschnitze;Mandarinen;Erdbeeren;
    Kekse;Muffins;Brownies;Toast Hawaii;Pizzabrötchen;Mini-Pizzen;Wasabi-Erbsen;Bananenchips;Laugenstangen;Mozzarella-Sticks;Chicken Nuggets;
    Mini-Frühlingsrollen;Mini-Frikadellen;Würstchen im Schlafrock;Käsestangen;Blätterteig-Schnecken;Bruschetta;Antipasti;Hummus mit Pita;
    Guacamole mit Chips;Tzatziki mit Brot;Kräuterbaguette;Käsespieße;Melonenstückchen;Gummibärchen;Schokolade;Schokoriegel;Eis am Stiel;Pudding;
    Wackelpudding;Trockenobst;Datteln;Karamell-Popcorn;Linsenchips;Gemüsechips;Kartoffelecken;Pommes;Zwiebelringe;Jalapeño-Poppers;Chicken Wings;
    Sushi-Röllchen;Brezel mit Obatzda;Frischkäse-Dip;Salami-Sticks;Beef Jerky;Energiekugeln;Müsliriegel;Gefüllte Weinblätter;Mini-Quiches`) },
  eis: { name: 'Eissorten', items: L(`Vanille;Schokolade;Zartbitter;Weiße Schokolade;Erdbeere;Stracciatella;Zitrone;Pistazie;Haselnuss;Mango;Cookies;
    Salted Caramel;Kokos;Himbeere;Joghurt;Malaga;Walnuss;Banane;Kirsche;Mint Chocolate Chip;Cheesecake;Tiramisu;Blaubeere;Kaffee;Wassermelone;
    Spaghetti-Eis;Schlumpfeis;Nutella;Waldmeister;Maracuja;Amarena;Zimt;Matcha;Erdnussbutter;Lakritz;Apfel;Pfirsich;Aprikose;Johannisbeere;Holunder;
    Rhabarber;Granatapfel;Litschi;Ananas;Orange;Blutorange;Grapefruit;Limette-Minze;Mojito;Eierlikör;Rum-Rosine;Kinderschokolade;Bueno;Oreo;Brownie;
    Karamell;Toffee;Dulce de Leche;Honig;Lavendel;Rose;Mohn;Sesam;Mascarpone;Ricotta-Feige;Kaugummi;Popcorn;Brezel-Karamell;Marzipan;Spekulatius;
    Lebkuchen;Kürbis;Schwarzwälder Kirsch;Sahne;Buttermilch-Zitrone;Mandel;Kokos-Ananas;Zitronen-Sorbet;Erdbeer-Basilikum`) },
  pizza: { name: 'Pizzabeläge', items: L(`Salami;Scharfe Salami;Kochschinken;Parmaschinken;Pilze;Ananas;Paprika;Zwiebeln;Rote Zwiebeln;Schwarze Oliven;
    Grüne Oliven;Peperoni;Thunfisch;Mais;Spinat;Rucola;Mozzarella;Büffelmozzarella;Burrata;Gorgonzola;Ziegenkäse;Feta;Parmesan;Cheddar;Hähnchen;
    Hackfleisch;Dönerfleisch;Sardellen;Kapern;Artischocken;Knoblauch;Tomaten;Kirschtomaten;Getrocknete Tomaten;Ei;Brokkoli;Auberginen;Zucchini;
    Jalapeños;Barbecuesoße;Bacon;Krabben;Garnelen;Lachs;Muscheln;Basilikum;Oregano;Rosmarin;Honig;Birne;Feigen;Walnüsse;Pinienkerne;Pesto;Trüffel;
    Kartoffeln;Spiegelei;Würstchen;Gyros;Sauce Hollandaise;Sour Cream;Avocado;Kürbis;Süßkartoffel;Spargel;Lauch;Chiliflocken;Banane;Nutella;
    Hirtenkäse;Brie;Pastrami;Pulled Pork;Mais und Bohnen`) },
  frueh: { name: 'Frühstück', items: L(`Brötchen mit Nutella;Rührei;Müsli;Croissant;Pancakes;Porridge;Avocado-Toast;Spiegelei mit Speck;Waffeln;
    Joghurt mit Obst;Franzbrötchen;Laugenbrezel;Toast mit Marmelade;Käsebrötchen;Smoothie-Bowl;Bircher Müsli;French Toast;Weißwurst mit Brezel;
    Bagel mit Frischkäse;Obstsalat;Cornflakes;Shakshuka;Eier Benedict;Pain au Chocolat;Quark mit Früchten;Leberwurstbrot;Granola;Honigbrot;Lachs-Bagel;
    Butterbrezel;Omelett;Crêpes;Weiches Frühstücksei;Hartgekochtes Ei;Mettbrötchen;Salamibrötchen;Schinkenbrötchen;Marmeladenbrötchen;
    Rosinenbrötchen;Zimtschnecke;Schokomüsli;Haferflocken mit Banane;Chiapudding;Overnight Oats;Acai-Bowl;Englisches Frühstück;Baked Beans;
    Hash Browns;Rösti;Pfannkuchen mit Ahornsirup;Hefezopf;Grießbrei;Frischkäsebrot mit Gurke;Tomate-Mozzarella-Brot;Rührei mit Lachs;
    Breakfast Burrito;Käseplatte;Wurstplatte;Kakao zum Frühstück;Frisch gepresster O-Saft;Brunch-Buffet;Kuchen vom Vortag;Kalte Pizza;
    Erdnussbutter-Toast;Bananenbrot;Schokobrötchen;Milchbrötchen;Vollkornbrot mit Butter;Käse-Schinken-Toast`) },
  drink: { name: 'Getränke', items: L(`Filterkaffee;Espresso;Cappuccino;Latte Macchiato;Flat White;Eiskaffee;Cold Brew;Schwarzer Tee;Grüner Tee;
    Pfefferminztee;Früchtetee;Kamillentee;Ingwertee;Chai Latte;Matcha Latte;Heiße Schokolade;Kalter Kakao;Milch;Erdbeermilch;Bananenmilch;
    Milchshake;Buttermilch;Ayran;Mango-Lassi;Bubble Tea;Smoothie;Cola;Cola Zero;Orangenlimo;Zitronenlimo;Spezi;Pfirsich-Eistee;Zitronen-Eistee;
    Ginger Ale;Tonic Water;Bitter Lemon;Mate-Limo;Energy Drink;Apfelschorle;Rhabarberschorle;Johannisbeerschorle;Holunderschorle;Orangensaft;
    Apfelsaft;Multivitaminsaft;Kirschsaft;Traubensaft;Ananassaft;Maracujasaft;Tomatensaft;Mangosaft;Kokoswasser;Sprudelwasser;Stilles Wasser;
    Wasser mit Zitrone;Kinderpunsch;Heiße Zitrone;Hagebuttentee;Rooibos;Malzbier;Sirup mit Wasser;Iced Matcha;Kirsch-Cola;Vanille-Cola;Glühwein;
    Aperol Spritz;Hugo;Sekt;Radler;Alkoholfreier Mojito;Eiskalter Pfefferminztee`) },
  fast: { name: 'Fast Food', items: L(`Big Mac;Chicken Nuggets;Pommes rot-weiß;Pommes mit Ketchup;Süßkartoffelpommes;Döner;Dürüm;Currywurst;Hot Dog;
    Cheeseburger;Chickenburger;Veggie-Burger;Chicken Wings;Pizza vom Lieferdienst;Burrito;Falafel-Wrap;Fischbrötchen;Frikadellenbrötchen;
    Onion Rings;Mozzarella Sticks;Chili Cheese Fries;Gyros-Teller;Lahmacun;Asia-Box;Frühlingsrollen;Sushi to go;Bubble Waffle;Crêpe mit Nutella;
    Bratwurst im Brötchen;Leberkäsbrötchen;Pizza-Ecke;Sub-Sandwich;Taco;Milchshake;Softeis-Becher;McFlurry;Apfeltasche;Whopper;Long Chicken;
    Hähnchen-Döner;Döner-Box;Pommes Spezial;Schaschlik;Gyros Pita;Kebab-Pizza;Pide;Börek to go;Calzone;Pasta to go;Ramen to go;Bao Buns;Bánh Mì;
    Hamburger;Crispy Chicken;Bratnudeln to go;Mantaplatte;Frittierter Camembert;Backfisch;Halbes Hähnchen;Laugenstange mit Käse;Hähnchen-Wrap;
    Pulled-Pork-Burger;Donut;Churros;Waffel am Stiel;Corn Dog;Loaded Fries`) },
  obst: { name: 'Obst und Gemüse', items: L(`Erdbeere;Banane;Apfel;Mango;Wassermelone;Honigmelone;Weintrauben;Kirsche;Ananas;Kiwi;Himbeere;Brombeere;
    Johannisbeere;Stachelbeere;Pfirsich;Nektarine;Aprikose;Pflaume;Birne;Orange;Mandarine;Grapefruit;Zitrone;Limette;Blaubeere;Granatapfel;Papaya;
    Maracuja;Litschi;Drachenfrucht;Kaki;Feige;Kokosnuss;Avocado;Gurke;Tomate;Paprika;Karotte;Brokkoli;Blumenkohl;Rosenkohl;Spinat;Mais;Erbsen;
    Grüne Bohnen;Zucchini;Aubergine;Kürbis;Rote Bete;Spargel;Pilze;Kohlrabi;Radieschen;Sellerie;Lauch;Zwiebel;Knoblauch;Süßkartoffel;Kartoffel;
    Grünkohl;Rotkohl;Sauerkraut;Fenchel;Artischocke;Okra;Pak Choi;Rucola;Feldsalat;Eisbergsalat;Oliven;Rhabarber;Chili;Cranberry;Physalis`) },

  date: { name: 'Date-Ideen', items: L(`Kino;Picknick im Park;Zusammen kochen;Spieleabend;Sterne gucken;Wellness-Tag;Freizeitpark;Minigolf;Bowling;Zoo;
    Museum;Escape Room;Karaoke;Konzert;Fahrradtour;Wandern;Schlittschuhlaufen;Weihnachtsmarkt;Frühstück im Bett;Filmmarathon;Brunch;Schwimmbad;
    Flohmarkt;Fotospaziergang;Kochkurs;Töpferkurs;Tanzen gehen;Roadtrip;Sonnenuntergang am See;Lagerfeuer;Plätzchen backen;Puzzle-Abend;Aquarium;
    Kletterhalle;Trampolinhalle;Lasertag;Kartfahren;Kanufahren;Tretboot fahren;Heißluftballon;Therme;Sauna;Massage zu zweit;Candle-Light-Dinner;
    Neues Restaurant testen;Streetfood-Markt;Weinprobe;Cocktailkurs;Malen nach Zahlen;Sushi-Kurs;Pizza selber machen;Fondue-Abend;Deckenburg bauen;
    Kissenschlacht;Tanzen im Wohnzimmer;Zeitkapsel basteln;Fotobox;Polaroid-Tag;Sonnenaufgang anschauen;Nachtwanderung;Erdbeeren pflücken;
    Kürbis schnitzen;Schneeballschlacht;Schlittenfahren;Strandtag;Inselausflug;Städtetrip;Zugfahrt ins Blaue;Camping;Hüttenwochenende;Planetarium;
    Theater;Musical;Comedy-Show;Open-Air-Kino;Autokino;Botanischer Garten;Schloss besichtigen;Bücherei-Date;Café-Hopping;Spa-Abend zu Hause;
    Quizabend in der Kneipe;Tierpark mit Streicheltieren;Drachen steigen lassen`) },
  urlaub: { name: 'Reiseziele', items: L(`Paris;Rom;Venedig;Florenz;Barcelona;Madrid;Sevilla;London;Edinburgh;Dublin;New York;Los Angeles;San Francisco;
    Las Vegas;Hawaii;Florida;Tokio;Kyoto;Seoul;Bangkok;Singapur;Hongkong;Bali;Vietnam;Kopenhagen;Stockholm;Amsterdam;Lissabon;Porto;Wien;Prag;Budapest;
    Krakau;Berlin;Hamburg;München;Island;Norwegische Fjorde;Lappland;Finnland;Schottland;Cornwall;Mallorca;Ibiza;Kanaren;Madeira;Azoren;Santorini;
    Kreta;Zypern;Malta;Sizilien;Sardinien;Korsika;Amalfiküste;Gardasee;Comer See;Toskana;Provence;Côte d’Azur;Bretagne;Kroatien;Montenegro;Istanbul;
    Türkische Riviera;Dubai;Ägypten;Marokko;Kapstadt;Safari in Kenia;Sansibar;Malediven;Seychellen;Mauritius;Sri Lanka;Indien;Kanada;Alaska;Mexiko;
    Karibik;Kuba;Costa Rica;Peru;Brasilien;Argentinien;Patagonien;Australien;Neuseeland;Alpen;Dolomiten;Schwarzwald;Ostsee;Nordsee;Sylt;Rügen;
    Bodensee;Disneyland;Lofoten;Färöer-Inseln`) },
  kuschel: { name: 'Zärtlichkeiten', items: L(`Umarmung;Stirnkuss;Händchenhalten;Löffelchen;Kopfkraulen;Rückenkratzen;Nasenküsschen;Massage;
    Kuscheln auf dem Sofa;Gute-Nacht-Kuss;Haare streicheln;Arm um die Schulter;Füße wärmen;Wangenkuss;Liebesbriefchen;Kitzeln;Gemeinsam einschlafen;
    Verliebte Blicke;Händedrücken im Kino;Huckepack;Tanzen in der Küche;Frühstück ans Bett;Kopf auf dem Schoß;Schmetterlingskuss;Zusammen baden;
    Morgenkuscheln;Kompliment mit Gänsehaut;Umarmung von hinten;Nasenstupser;Schulterkuss;Decke teilen;Zuflüstern;Fußmassage;Nackenmassage;
    Handmassage;Eincremen;Kopf an die Schulter lehnen;Verschränkte Finger;Gute-Morgen-Kuss;Abschiedskuss an der Tür;Begrüßungsumarmung;
    Liebesnachricht aufs Handy;Zettel in der Jackentasche;Lieblingssong widmen;Unter der Decke Film gucken;Im Regen tanzen;Wange an Wange;
    Durchs Haar wuscheln;Schlafende Person zudecken;Tee ans Bett bringen;Kuscheln mit Wärmflasche;Hand auf dem Knie beim Autofahren;
    Umarmen, bis einer loslässt;Gute-Nacht-Geschichte;Rücken an Rücken lesen;Langer Kuss;Kuss auf die Hand;Zusammen schaukeln`) },
  geschenk: { name: 'Geschenke', items: L(`Blumen;Schokolade;Liebesbrief;Date-Gutschein;Kuscheldecke;Kette;Ring;Armband;Ohrringe;Buch;Konzertkarten;Parfüm;
    Fotobuch;Selbstgebackenes;Duftkerze;Zimmerpflanze;Videospiel;Brettspiel;Kurzurlaub;Pullover;Kuscheltier;Massage-Gutschein;Wellness-Set;
    Tasse mit Foto;Puzzle vom Foto;Sternenkarte;Lego-Set;Kochbuch;Abendessen im Restaurant;Kopfhörer;Kuschelsocken;Bilderrahmen;Selbstgemaltes Bild;
    Erlebnis-Gutschein;Pyjama;Teeset;Kaffeemaschine;Sofortbildkamera;Smartwatch;Rucksack;Handtasche;Armbanduhr;Sonnenbrille;Schal;Mütze;Hausschuhe;
    Bademantel;Badekugeln;Pralinen;Theaterkarten;Freizeitpark-Tickets;Kletterkurs;Tanzkurs;Lieblingsfilm als Sammlerbox;Schallplatte;Plattenspieler;
    Lichterkette;Nachtlicht;Kissen mit Foto;Gravierter Schlüsselanhänger;Briefe zum Öffnen, wenn …;Glas mit 365 Gründen;Playlist;
    Selbstgeschnittenes Video;Gedicht;Überraschungsfrühstück;Zeitschriften-Abo;Terrarium;Bonsai;Gutschein für einen Wunsch;Fotoshooting zu zweit`) },
  sonntag: { name: 'Faule Sonntage', items: L(`Ausschlafen;Lange frühstücken;Serien gucken;Spaziergang;Kuscheln;Brettspiel;Baden;Kuchen backen;Lesen;
    Mittagsschlaf;Pizza bestellen;Fotos angucken;Freunde treffen;Sport;Puzzeln;Zocken;Kino;Café;Musik hören;Tagebuch schreiben;Aufräumen;
    Pläne schmieden;Mit der Familie telefonieren;Malen;Yoga;Podcast hören;Ausflug ins Grüne;Pyjama bis abends;Gesichtsmaske;Fahrrad fahren;
    Neues Rezept ausprobieren;Flohmarkt;Museum;Zoo;Waffeln backen;Kaffee und Kuchen;Sonntagsbraten;Brunch mit Freunden;Joggen;Schwimmen;Sauna;
    Dokus gucken;Filmklassiker;Hörbuch;Stricken;Basteln;Pflanzen umtopfen;Vögel beobachten;Gaming-Marathon;Karten spielen;Fotos ausdrucken;
    Wochenplan schreiben;Vorkochen;Nägel lackieren;Sterne gucken;Grillen;Eis essen gehen;Spritztour mit dem Auto;Tatort gucken;Einfach nichts tun;
    Deckenburg;Tanzen im Pyjama`) },
  fest: { name: 'Feste und Anlässe', items: L(`Weihnachten;Heiligabend;Silvester;Neujahr;Geburtstag;Ostern;Halloween;Valentinstag;Jahrestag;Karneval;Nikolaus;
    Erster Advent;Hochzeit;Sommerferien;Erster Schnee;Oktoberfest;Muttertag;Vatertag;Grillsaison;Frühlingsanfang;Sommeranfang;Herbstanfang;
    Weihnachtsmarkt-Zeit;Kürbiszeit;Erdbeerzeit;Spargelzeit;Zeugnistag;Erster Urlaubstag;Freitagabend;Brückentag;Einweihungsparty;Abschlussfeier;
    Kindergeburtstag;Weltkuscheltag;Tag der Deutschen Einheit;Pfingsten;Sankt Martin;Erntedank;Rosenmontag;Ostereiersuche;Plätzchenbacktag;
    Baum schmücken;Dreikönigstag;Junggesellenabschied;Babyparty;Gartenparty;Pyjamaparty;Tag des Kusses;Sommersonnenwende;Wintersonnenwende;
    Chinesisches Neujahr;Thanksgiving;Montag nach dem Urlaub;Letzter Schultag;Namenstag`) },
  zeit: { name: 'Tageszeiten und Wetter', items: L(`Sonnenaufgang;Früher Morgen;Vormittag;Mittagspause;Nachmittag;Goldene Stunde;Sonnenuntergang;Mitternacht;
    Drei Uhr nachts;Regentag;Gewitter;Schneefall;Nebel;Hitzewelle;Frühlingsregen;Herbststurm;Sternenklare Nacht;Graues Novemberwetter;
    Erster warmer Tag;Regenbogen;Glatteis;Sommernacht;Frostiger Wintermorgen;Lauer Abend;Hagel;Nieselregen;Sonne mit Wolken;Pulverschnee;Morgentau;
    Vollmond;Dämmerung;Hochnebel;Sommerregen;Wolkenloser Himmel;Altweibersommer;Blätterfall;Kirschblüte;Tauwetter;Schneematsch;Raureif;Polarlichter;
    Sternschnuppen;Wetterleuchten;Windstille;Böiger Wind;Schwüle;Klirrende Kälte;Montagmorgen;Freitagnachmittag;Samstagabend;Sonntagmorgen;Frühling;
    Sommer;Herbst;Winter`) },
  zukunft: { name: 'Lebensträume', items: L(`Haus mit Garten;Weltreise;Hund adoptieren;Hochzeit;Eigenes Café;Bauernhof;Wohnung am Meer;Polarlichter sehen;
    Auswandern;Eine Sprache lernen;Ein Buch schreiben;Instrument lernen;Marathon laufen;Tauchschein machen;Fallschirmspringen;Hütte in den Bergen;
    Wohnmobil-Tour;Kinder;Gemüsegarten;Japan bereisen;Großes Fest feiern;Tanzkurs;Eigene Firma;Bootsführerschein;Ein Jahr Auszeit;Katze und Hund;
    Kochbuch schreiben;Heißluftballon fahren;Dachterrasse;Baumhaus;Konzert in der ersten Reihe;Alle Kontinente besuchen;Zusammen alt werden;
    Altbau mit Stuck;Haus am See;Eigener Pool;Kamin im Wohnzimmer;Bibliothek zu Hause;Gaming-Zimmer;Hühner halten;Ein Pferd;Bienen halten;
    Mit Delfinen schwimmen;Safari;Pyramiden sehen;Route 66 fahren;Transsibirische Eisenbahn;Kreuzfahrt;Ehegelübde erneuern;Jeden Sonntag Familienessen;
    Partner-Tattoo;Patenschaft für ein Tier;Ehrenamt;Tiny House;Ferienhaus im Süden;Rente am Meer;Eigene Werkstatt;Ein Musical sehen am Broadway`) },
  haus: { name: 'Hausarbeit', top: 'Mach ich gern', bot: 'Bloß nicht', items: L(`Staubsaugen;Abwaschen;Spülmaschine einräumen;Spülmaschine ausräumen;
    Wäsche waschen;Wäsche aufhängen;Wäsche zusammenlegen;Bügeln;Bad putzen;Klo putzen;Fenster putzen;Müll rausbringen;Einkaufen;Kochen;Betten beziehen;
    Staub wischen;Boden wischen;Kühlschrank aufräumen;Backofen putzen;Pflanzen gießen;Altglas wegbringen;Pfandflaschen wegbringen;
    Kleiderschrank ausmisten;Spiegel putzen;Duschwand abziehen;Herd schrubben;Mülleimer sauber machen;Briefkasten leeren;Wocheneinkauf planen;
    Rasen mähen;Unkraut zupfen;Schuhe putzen;Keller aufräumen;Paket zur Post bringen;Abfluss frei machen;Wasserkocher entkalken;Kühlschrank abtauen;
    Vorhänge waschen;Sofa absaugen;Katzenklo sauber machen;Gassi gehen;Auto waschen;Tanken;Glühbirne wechseln;Möbel aufbauen;Bilder aufhängen;
    Rechnungen bezahlen;Steuererklärung;Termine ausmachen;Geschenke einpacken;Handtücher wechseln;Mikrowelle sauber machen;Schubladen sortieren;
    Laub fegen;Schnee schippen;Balkon fegen;Kaffeemaschine entkalken;Brotdosen packen;Spinnweben entfernen;Fensterbank abwischen`) },

  super: { name: 'Superkräfte', top: 'Will ich haben', bot: 'Brauch ich nicht', items: L(`Fliegen;Unsichtbar werden;Gedanken lesen;Zeitreisen;
    Teleportieren;Superstärke;Mit Tieren sprechen;Unsterblich sein;Heilen;Gestalt wandeln;Zeit anhalten;Wetter steuern;Durch Wände gehen;
    Jede Sprache sprechen;Nie müde werden;Röntgenblick;Supergeschwindigkeit;Telekinese;Unter Wasser atmen;Feuer kontrollieren;Eis kontrollieren;
    Blitze schleudern;Pflanzen wachsen lassen;Fotografisches Gedächtnis;Immer Glück haben;Zukunft sehen;Sich klonen;Nie frieren;Schrumpfen;
    Riesig werden;Essen ohne zuzunehmen;Perfekter Orientierungssinn;Sofort einschlafen;Lügen erkennen;Gefühle anderer spüren;Träume steuern;
    Mit Pflanzen reden;Nachtsicht;Supergehör;Gummikörper;Magnetkraft;Kraftfelder;Gegenstände lebendig machen;Erinnerungen löschen;
    Jedes Instrument spielen;Alles Wissen der Welt;Jedes Talent sofort lernen;Unendlich Geld;Licht erzeugen;Kräfte kopieren;Wasser kontrollieren;
    Portale öffnen;Gute Laune verbreiten;Nie krank werden;Mit Geistern sprechen;Zeit zurückspulen;Sich in Tiere verwandeln;Auf Wasser laufen;
    Schwerelos schweben;Pause-Knopf fürs Leben`) },
  tier: { name: 'Tiere', items: L(`Katze;Hund;Panda;Pinguin;Otter;Fuchs;Elefant;Giraffe;Faultier;Koala;Quokka;Hase;Meerschweinchen;Hamster;Igel;
    Eichhörnchen;Delfin;Wal;Orca;Löwe;Tiger;Leopard;Gepard;Wolf;Eisbär;Braunbär;Eule;Papagei;Flamingo;Schildkröte;Alpaka;Lama;Kuh;Schwein;Ziege;Schaf;
    Pferd;Esel;Pony;Ente;Gans;Huhn;Waschbär;Roter Panda;Axolotl;Seehund;Capybara;Frosch;Chamäleon;Gecko;Schlange;Krokodil;Hai;Rochen;Seepferdchen;
    Qualle;Oktopus;Schmetterling;Marienkäfer;Biene;Hummel;Spinne;Fledermaus;Maulwurf;Dachs;Biber;Reh;Hirsch;Elch;Rentier;Kamel;Känguru;Zebra;Nashorn;
    Nilpferd;Gorilla;Schimpanse;Erdmännchen;Kolibri;Pfau;Tukan;Storch;Möwe;Wombat;Schnabeltier;Ameisenbär;Chinchilla;Frettchen`) },
  nervt: { name: 'Was am meisten nervt', top: 'Nervt am meisten', bot: 'Stört kaum', items: L(`Langsames WLAN;Wecker am Montag;Leerer Akku;
    Mücke im Schlafzimmer;Kalter Kaffee;Verschwundene Socken;Nasse Socken;Lange Schlangen;Verspätete Bahn;Laute Nachbarn;Klebrige Finger;Schnupfen;
    Werbung im Video;Passwort vergessen;Verknotete Kabel;Krümel im Bett;Volle Spülmaschine;Stau;Spoiler;Leere Klopapierrolle;Zu kurze Bettdecke;
    Kopfschmerzen;Schluckauf;Kalte Füße;Schmutziges Geschirr;Updates beim Hochfahren;Quietschende Tür;Stromausfall;Schmatzen;Abgelaufene Milch;
    Zahnarzttermin;Regen ohne Schirm;Sonne im Gesicht beim Fahren;Glatte Gehwege;Fruchtfliegen;Tropfender Wasserhahn;Kratzende Etiketten;
    Leerer Kühlschrank;Haare im Abfluss;Falsche Bestellung;Kaltes Essen;Verbrannte Zunge;Zeh am Tisch stoßen;Papierschnitt;Scheibe kratzen im Winter;
    Schnarchen;Werbeanrufe;Kein Netz;Langsame Kasse;Lautes Telefonieren im Zug;Cookie-Banner;Kein Parkplatz;Sand in den Schuhen;Beschlagene Brille;
    Druckerprobleme;Formulare ausfüllen;Offene Zahnpastatube;Licht angelassen;Ohrwurm;Juckender Mückenstich;Sonnenbrand;Muskelkater;
    Paket nicht zugestellt;Spam-Mails;Volle Mülltonne;Akku bei 1 %;Kabel zu kurz;Gesprungenes Handydisplay`) },
  kind: { name: 'Kindheit', items: L(`Sandkasten;Schaukeln;Verstecken spielen;Fangen spielen;Barbie;Lego;Playmobil;Polly Pocket;Tamagotchi;Gameboy;
    Nintendo DS;Kassetten hören;Benjamin Blümchen;Bibi Blocksberg;Bibi und Tina;Die drei ???;TKKG;Sendung mit der Maus;Löwenzahn;Sandmännchen;
    Teletubbies;Pokémon-Karten;Yu-Gi-Oh-Karten;Panini-Sticker;Überraschungsei;Hüpfburg;Rutsche;Malbuch;Freundebuch;Schulranzen;Wasserbomben;
    Klassenfahrt;Laterne basteln;Schneemann bauen;Seifenblasen;Gummitwist;Eis vom Eiswagen;Märchen;Kuscheltier;Stützräder;Ferienlager;Kinderdisco;
    Hörspiel zum Einschlafen;Baumhaus;Straßenkreide;Rollschuhe;Tretroller;Bobbycar;Höhle im Kinderzimmer;Furby;Diddl-Blätter;Glitzer-Gelstifte;
    Schleich-Tiere;Kaufladen;Kinderküche;Puppenhaus;Matchbox-Autos;Carrera-Bahn;Ritterburg;Prinzessinnenkleid;Piratenparty;Topfschlagen;Sackhüpfen;
    Eierlaufen;Kinderschminken;Schwimmflügel;Seepferdchen-Abzeichen;Schultüte;Pausenbrot;Trinkpäckchen;Sesamstraße;Benjamin-Blümchen-Kassetten`) },
  job: { name: 'Traumjobs', items: L(`Im All forschen;Im Zoo arbeiten;Eine Bäckerei führen;Filme drehen;Auf der Bühne singen;Flugzeuge fliegen;
    Wale erforschen;Häuser entwerfen;Videospiele entwickeln;Tiere heilen;Brände löschen;Schätze ausgraben;Mode entwerfen;Im Ballett tanzen;
    Dinge erfinden;Im Zirkus auftreten;Torten backen;Gärten anlegen;Babys auf die Welt helfen;Im Labor forschen;Verbrecher jagen;Blumen binden;
    In einer Bücherei arbeiten;Um die Welt reisen;Romane schreiben;Eis verkaufen;Ein Schiff steuern;Vulkane erforschen;Fotos machen;
    Kinder unterrichten;Im Restaurant kochen;Menschen heilen;Bücher illustrieren;Ein Hotel führen;Pralinen herstellen;Möbel bauen;
    Das Wetter vorhersagen;Bäume pflanzen;Pferde trainieren;Hunde ausbilden;Kinderbücher schreiben;Musik komponieren;Im Radio moderieren;
    Nachrichten sprechen;Brücken bauen;Roboter bauen;Apps programmieren;Sterne beobachten;Dinosaurier ausgraben;Gemälde restaurieren;Parfüm kreieren;
    Profi-Zocken;Hochzeiten planen;Reiseführer schreiben;Tiere fotografieren;Durchs Museum führen;Auf einem Kreuzfahrtschiff arbeiten;
    Ski unterrichten;Surfen unterrichten;Yoga unterrichten;Ein Tierheim leiten;Einen Leuchtturm bewachen;Zug fahren;Feuerwerke planen`) },
  sport: { name: 'Sportarten', items: L(`Fußball;Basketball;Volleyball;Tennis;Badminton;Tischtennis;Schwimmen;Joggen;Radfahren;Yoga;Pilates;Klettern;
    Bouldern;Skifahren;Snowboarden;Schlittschuhlaufen;Reiten;Tanzen;Boxen;Turnen;Handball;Golf;Bowling;Minigolf;Surfen;Kanu fahren;Wandern;Inlineskaten;
    Trampolinspringen;Zumba;Leichtathletik;Fechten;Rudern;Eishockey;Wasserball;Synchronschwimmen;Eiskunstlauf;Curling;Biathlon;Langlauf;Skispringen;
    Bobfahren;Rodeln;Formel 1;Motocross;BMX;Skateboarden;Parkour;Kitesurfen;Segeln;Stand-up-Paddling;Tauchen;Judo;Karate;Taekwondo;Ringen;Sumo;
    Bogenschießen;Darts;Billard;Squash;Padel;American Football;Rugby;Baseball;Hockey;Triathlon;Marathon;Crossfit;Spinning;Ballett;Cheerleading;
    Völkerball;Frisbee;Beachvolleyball;E-Sport`) },
  musik: { name: 'Musikrichtungen', items: L(`Pop;Rock;Hip-Hop;Rap;Deutschrap;Schlager;Techno;House;Trance;Drum and Bass;Dubstep;Klassik;Oper;Jazz;Blues;
    Country;Folk;Metal;Hardrock;Punk;Indie;Alternative;Grunge;K-Pop;J-Pop;Anime-Openings;Reggae;Dancehall;Reggaeton;R&B;Soul;Funk;Disco;Elektro;
    Synthwave;Filmmusik;Videospielmusik;Musical;Volksmusik;Lofi;Akustik;Latin;Salsa;Tango;Flamenco;Afrobeats;Gospel;80er-Hits;90er-Hits;2000er-Hits;
    Weihnachtslieder;Kinderlieder;Ballermann-Hits;Neue Deutsche Welle;Singer-Songwriter;Chanson;Bossa Nova;Ambient;A cappella;Lagerfeuerlieder;
    Boybands;Girlbands;Emo;Ska;Gothic`) },
  spiel: { name: 'Spiele', items: L(`Uno;Monopoly;Mensch ärgere dich nicht;Catan;Scrabble;Activity;Tabu;Wer bin ich?;Stadt Land Fluss;Mario Kart;
    Mario Party;Super Smash Bros.;Minecraft;Animal Crossing;Die Sims;Fortnite;Tetris;Pac-Man;Just Dance;Twister;Jenga;Schach;Dame;Mühle;Backgammon;
    Kniffel;Memory;Ligretto;Phase 10;Dixit;Codenames;Exploding Kittens;Pictionary;Das Spiel des Lebens;Cluedo;Rummikub;Skip-Bo;Werwolf;Just One;
    Zug um Zug;Halli Galli;Domino;Puzzle;Wizard;Mau-Mau;Skat;Poker;Doppelkopf;Solitär;Schiffe versenken;Vier gewinnt;Tic-Tac-Toe;Galgenraten;
    Ich sehe was, was du nicht siehst;Flaschendrehen;Wahrheit oder Pflicht;Montagsmaler;Stille Post;Carcassonne;Azul;Wingspan;Kakerlakenpoker;Hanabi;
    The Mind;Splendor;Das verrückte Labyrinth;Scotland Yard;Risiko;Trivial Pursuit;Escape-Spiel;Krimidinner;Sudoku;Kreuzworträtsel;Wordle`) },
  duft: { name: 'Düfte', items: L(`Frisch gemähtes Gras;Regen;Kaffee;Frisches Brot;Vanille;Zimt;Lavendel;Rosen;Meer;Sonnencreme;Frische Wäsche;
    Kaminfeuer;Tannenbaum;Waffeln;Popcorn;Erdbeeren;Zitrone;Pfefferminze;Neue Bücher;Babyshampoo;Kokos;Schokolade;Grillen;Bratapfel;Flieder;Pfirsich;
    Holz;Leder;Weihnachtsplätzchen;Orangenschale;Basilikum;Jasmin;Benzin;Knete;Mandarine;Sandelholz;Moschus;Kirschblüte;Maiglöckchen;Heu;Pferdestall;
    Schwimmbad;Bibliothek;Weihnachtsmarkt;Glühwein;Zuckerwatte;Gebrannte Mandeln;Pizzaofen;Knoblauch in der Pfanne;Angebratene Zwiebeln;Babypuder;
    Seife;Frisch geputztes Bad;Neues Auto;Lagerfeuer;Waldboden;Pilze;Rosmarin;Ingwer;Kardamom;Karamell;Honig;Bienenwachs;Wolle;Radiergummi;
    Wachsmalstifte;Erdbeerkaugummi;Hefeteig;Grüner Apfel;Melone;Gurke;Tomatenpflanze;Nasser Hund;Katzenfell`) },
  monster: { name: 'Fabelwesen', items: L(`Drache;Einhorn;Meerjungfrau;Vampir;Werwolf;Elfe;Zwerg;Kobold;Troll;Riese;Phönix;Greif;Pegasus;Kraken;Yeti;
    Nessie;Geist;Zombie;Hexe;Zauberer;Fee;Golem;Basilisk;Zentaur;Minotaurus;Sphinx;Kitsune;Gremlin;Mumie;Wichtel;Gnom;Hydra;Chimäre;
    Frankensteins Monster;Banshee;Dschinn;Kappa;Oni;Tengu;Wendigo;Chupacabra;Bigfoot;Sirene;Harpyie;Medusa;Zyklop;Satyr;Faun;Nymphe;Kelpie;
    Leprechaun;Baba Jaga;Rübezahl;Krampus;Lindwurm;Wolpertinger;Kerberos;Leviathan;Gargoyle;Poltergeist;Doppelgänger;Sandmann;Zahnfee;Osterhase`) },
};
