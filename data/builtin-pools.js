// Built-in question pools, read-only. Copied from the original Electron quiz (quiz.json).
// Shape: pools[] -> pool = topics[] -> topic = { name, questions: [{ question, answer }] }

var builtinPools = [
  [
    {
      "name": "Allgemeinwissen",
      "questions": [
        {
          "question": "Was bedeutet das Wort \"Advent\"?",
          "answer": "Ankunft"
        },
        {
          "question": "Wie heißt der Palast der englischen Königsfamilie der in London steht?",
          "answer": "Buckingham-Palace"
        },
        {
          "question": "Was versteht man unter einem Krampus?",
          "answer": "Knecht Ruprecht"
        },
        {
          "question": "Welche Rose blüht zur Weihnachtszeit?",
          "answer": "Christrose"
        },
        {
          "question": "Wo befindet sich das sogenannte 8. Weltwunder?",
          "answer": "Die Reis-Terrassen von Baguio"
        },
        {
          "question": "Welche Automarke hat einen Blitz auf dem Kühlergrill?",
          "answer": "Opel"
        },
        {
          "question": "Wer atmet am schnellsten? Maus, Mensch oder Huhn?",
          "answer": "Maus"
        },
        {
          "question": "Wie heißt das Kamel Südamerikas?",
          "answer": "Lama"
        },
        {
          "question": "Was ist ein Skalp?",
          "answer": "Kopfhaut"
        },
        {
          "question": "Was ist eine Fata Morgana?",
          "answer": "Luftspiegelung"
        }
      ]
    },
    {
      "name": "Astronomie",
      "questions": [
        {
          "question": "Was sind schwarze Löcher?",
          "answer": "Äußerst extreme Gravitation"
        },
        {
          "question": "Wodurch werden die Gezeiten verursacht?",
          "answer": "Mond"
        },
        {
          "question": "Durch welchen Ort läuft der Null-Meridian?",
          "answer": "Greenwich, London"
        },
        {
          "question": "Was ist ein Lichtjahr?",
          "answer": "Die Entfernung, die Licht in einem Jahr zurücklegt (9,5 Billionen km)"
        },
        {
          "question": "Welcher Planet ist der Sonne am nächsten?",
          "answer": "Merkur"
        },
        {
          "question": "Wer betrat als erster Mensch den Mond?",
          "answer": "Neil Armstrong"
        },
        {
          "question": "Wodurch entsteht Sonnenfinsternis?",
          "answer": "Durch die Verdeckung durch den Mond"
        },
        {
          "question": "Wie heißt der Mond Jupiters?",
          "answer": "Europa"
        },
        {
          "question": "Welcher Planet wurde als letzter entdeckt?",
          "answer": "Uranus"
        },
        {
          "question": "Welcher Stern ist der Erde am nächsten?",
          "answer": "Sonne"
        }
      ]
    },
    {
      "name": "Bibel",
      "questions": [
        {
          "question": "An welchem See liegt Kapernaum?",
          "answer": "See Genezareth"
        },
        {
          "question": "Nenne das 10. Gebot!",
          "answer": "Du sollst nicht begehren deines nächsten Weib."
        },
        {
          "question": "War Jesus einmal in Ägypten?",
          "answer": "Ja"
        },
        {
          "question": "Was bedeutet Evangelium wörtlich?",
          "answer": "Frohe Botschaft"
        },
        {
          "question": "Was heißt Hosianna?",
          "answer": "Hilf doch, oh Gott!"
        },
        {
          "question": "Wo steht die Bergpredigt?",
          "answer": "Matthäus 5-7"
        },
        {
          "question": "Nach welchem König sind Urteile benannt, die unkonventionell, aber gerecht sind?",
          "answer": "Salomo"
        },
        {
          "question": "Was versteht man unter Pentateuch?",
          "answer": "5 Bücher Mose"
        },
        {
          "question": "Welcher König ließ den Tempel von Jerusalem errichten?",
          "answer": "Salomo"
        },
        {
          "question": "Was versteht man unter der Vulgata?",
          "answer": "Lateinische Bibelübersetzung von Hieronymus"
        }
      ]
    },
    {
      "name": "Kino",
      "questions": [
        {
          "question": "In welchem Film spielte Dustin Hoffmann einen Autisten?",
          "answer": "Rain Man"
        },
        {
          "question": "In welcher Stadt an der Riviera finden alljährlich Filmfestspiele statt?",
          "answer": "Cannes"
        },
        {
          "question": "Welchen Beruf hat \"Indiana Jones\"?",
          "answer": "Archäologe"
        },
        {
          "question": "Welcher britische Filmregisseur drehte \"Psycho\" und \"Die Vögel\"?",
          "answer": "Alfred Hitchcock"
        },
        {
          "question": "Wie heißt das Haus, in dem Pippi Langstrumpf mit ihrem Affen Herr Nielson wohnt?",
          "answer": "Villa Kunterbunt"
        },
        {
          "question": "Wie nennt man die Neuverfilmung eines bereits existierenden Films?",
          "answer": "Remake"
        },
        {
          "question": "Welcher tierische Kriminalbeamte wurde zum TV-Liebling im deutschsprachigen Raum?",
          "answer": "Kommissar Rex"
        },
        {
          "question": "In welchem Film geht es um einen Jungen, der einen Außerirdischen trifft?",
          "answer": "E.T."
        },
        {
          "question": "Wie heißt der Western mit der berühmtesten Titelmelodie?",
          "answer": "Spiel mir das Lied vom Tod."
        },
        {
          "question": "Was ist der richtige Name von Flynn Rider?",
          "answer": "Eugene Fitzherbert"
        }
      ]
    },
    {
      "name": "Mineralien",
      "questions": [
        {
          "question": "Was ist ein Atoll?",
          "answer": "Ringförmiges Korallenriff"
        },
        {
          "question": "Wie heißen Tropfsteine, welche sich von unten ausbilden?",
          "answer": "Stalakmiten"
        },
        {
          "question": "Woraus besteht ein Diamant?",
          "answer": "Kohlenstoff"
        },
        {
          "question": "Wie nennt man flüssiges Gestein?",
          "answer": "Magma / Lava"
        },
        {
          "question": "Was sind Erze?",
          "answer": "Metallhaltige Mineralien"
        },
        {
          "question": "Welche chemische Verbindung wird of als Nagellack verwendet?",
          "answer": "Aceton"
        },
        {
          "question": "Welches Metall findet man sowohl in Messing als auch in Bronze?",
          "answer": "Kupfer"
        },
        {
          "question": "Welches Edelgas wird als Leuchtstoff in Röhren verwendet?",
          "answer": "Argon"
        },
        {
          "question": "Welches Metall ist bei Raumtemperatur flüssig?",
          "answer": "Quecksilber / Gallium"
        },
        {
          "question": "Was ist das Endprodukt, wenn man Schwefel, Salpeter und Holzkohle im richtigen Verhältnis mischt?",
          "answer": "Schießpulver"
        }
      ]
    },
    {
      "name": "Fremdwörter",
      "questions": [
        {
          "question": "Welches lateinische Wort ersetzt das deutsche Wort \"Geviert\"?",
          "answer": "Quadrat"
        },
        {
          "question": "Was versteht man unter Aversion?",
          "answer": "Abneigung"
        },
        {
          "question": "Was versteht man unter Emphase?",
          "answer": "Nachdruck"
        },
        {
          "question": "Was versteht man unter Litoral?",
          "answer": "Buchstabentreue"
        },
        {
          "question": "Was versteht man unter Pylon?",
          "answer": "Säule / Träger"
        },
        {
          "question": "Was ist die Übersetzung von \"Apokalypse\"?",
          "answer": "Offenbarung / Aufdeckung"
        },
        {
          "question": "Was ist eine Persiflage?",
          "answer": "\"Verarschung\""
        },
        {
          "question": "Was versteht man unter Fatalität?",
          "answer": "Verhängnis"
        },
        {
          "question": "Was versteht man unter Neuralgie?",
          "answer": "Nervenschmerz"
        },
        {
          "question": "Was versteht man unter \"Parthenogenese\"?",
          "answer": "Jungfernzeugung"
        }
      ]
    },
    {
      "name": "Medizin",
      "questions": [
        {
          "question": "Unter welchem Markenname ist Acetylsalicylsäure bekannt?",
          "answer": "Aspirin"
        },
        {
          "question": "Was ist passiert, wenn man sich eine Fraktur zugezogen hat?",
          "answer": "Knochenbruch"
        },
        {
          "question": "Welches Tier war 1984 Organspender für das Herz eines Babies?",
          "answer": "Affe (Pavian)"
        },
        {
          "question": "Wie heißt die Regenbogenhaut des Auges?",
          "answer": "Iris"
        },
        {
          "question": "Wie heißt die Zeit zwischen Ansteckung und Ausbruch einer Krankheit?",
          "answer": "Inkubationszeit"
        },
        {
          "question": "Was sind Barbiturate?",
          "answer": "Schlafmittel"
        },
        {
          "question": "Was behandelt ein Urologe?",
          "answer": "Harnwegserkrankungen"
        },
        {
          "question": "Wie nennt man das Gegengift, das man bei einem Schlangenbiss bekommt?",
          "answer": "Serum"
        },
        {
          "question": "Wie lautet der medizinische Fachausdruck für Zahnfleischschwund?",
          "answer": "Parodonthose"
        },
        {
          "question": "Wie nennt man den unteren Abschluss der menschlichen Wirbelsäule?",
          "answer": "Steißbein"
        }
      ]
    },
    {
      "name": "Geographie",
      "questions": [
        {
          "question": "An welchem Fluss liegt Berlin?",
          "answer": "Spree"
        },
        {
          "question": "Wie heißt der längste Fluss der Erde?",
          "answer": "Nil (6671km)"
        },
        {
          "question": "Welches ist das größte Heidegebiet Deutschlands?",
          "answer": "Lüneburger Heide"
        },
        {
          "question": "In welches stehende Gewässer mündet der Jordan?",
          "answer": "Totes Meer"
        },
        {
          "question": "Wie heißt die prähistorische Anlage mit den großen Steinblöcke nordwestlich von Salisbury?",
          "answer": "Stonehenge"
        },
        {
          "question": "Wie heißen die Ureinwohner Australiens?",
          "answer": "Aborigines"
        },
        {
          "question": "Wo lebten die Inkas?",
          "answer": "Peru"
        },
        {
          "question": "Wie heißt der höchste Berg Afrikas?",
          "answer": "Kilimandscharo"
        },
        {
          "question": "Wo befindet sich der Elbtunnel?",
          "answer": "Hamburg (St.Pauli - Steinwerder)"
        },
        {
          "question": "Wie viel Prozent der Erdoberfläche sind Wasser?",
          "answer": "71 %"
        }
      ]
    },
    {
      "name": "Sport",
      "questions": [
        {
          "question": "Wie nennt man die Mischung aus Fußball, Reitsport und Golf?",
          "answer": "Polo"
        },
        {
          "question": "Wie lang ist eine Marathonstrecke?",
          "answer": "ca. 42 km"
        },
        {
          "question": "Was muß ein Fußballer tun, um einen Hattrick zu erzielen?",
          "answer": "Drei Tore hintereinander innerhalb einer Halbzeit erzielen."
        },
        {
          "question": "Wie nennt man rabiate Fußballfans die oft durch Schlägereien und Alkoholkonsum auffallen?",
          "answer": "Hooligans"
        },
        {
          "question": "Welche Farbe haben die Torstangen im Eishockey?",
          "answer": "Rot"
        },
        {
          "question": "Wie wird ein Segelwettbewerb genannt?",
          "answer": "Regatta"
        },
        {
          "question": "In welchem Abstand finden die Fußballweltmeisterschaften statt?",
          "answer": "4 Jahre"
        },
        {
          "question": "In welcher Sportart muß man 3,8 km schwimmen, 180 km Fahrradfahren und einen Marathonlauf absolvieren?",
          "answer": "Supertriathlon"
        },
        {
          "question": "Wie heißt der in Japan äußerst angesehene Ringkampf-Sport?",
          "answer": "Sumo"
        },
        {
          "question": "Wie nennt man die olympischen Spiele für Körperbehinderte?",
          "answer": "Paralympics"
        }
      ]
    },
    {
      "name": "Geschichte",
      "questions": [
        {
          "question": "Nach welchem germanischen Volksstamm bezeichnet man noch heute sinnlose Beschädigungen?",
          "answer": "Vandalen"
        },
        {
          "question": "Von welchem Land trennte sich Norwegen 1905?",
          "answer": "Schweden"
        },
        {
          "question": "Welchen Titel trugen die Könige des alten Ägyptens?",
          "answer": "Pharao"
        },
        {
          "question": "Wann endete der zweite Weltkrieg für Deutschland?",
          "answer": "8. Mai 1945"
        },
        {
          "question": "Was wurde in den so genannten \"Prohibitionsjahren\", in den USA verboten?",
          "answer": "Alkohol"
        },
        {
          "question": "Wegen was scheiterten Napoleon und Hitler in Russland gemeinsam?",
          "answer": "Russischer Winter"
        },
        {
          "question": "Welcher \"Unfall\" versetzte 1986 ganz Europa in Panik?",
          "answer": "Der GAU in Tschernobyl"
        },
        {
          "question": "Welcher Bürgerrechtler motivierte seine Mitmenschen mit den Worten \"...ich habe einen Traum...\"?",
          "answer": "Martin Luther King"
        },
        {
          "question": "Welcher Entdecker lebte bis zu seinem Tode in dem Irrglauben, er wäre in Indien gewesen?",
          "answer": "Christoph Kolumbus"
        },
        {
          "question": "Welcher antike Feldherr starb, nachdem der den Großteil der damals bekannten Welt erobert hatte?",
          "answer": "Alexander der Große"
        }
      ]
    },
    {
      "name": "Kunst",
      "questions": [
        {
          "question": "Welche Musikinstrumente tragen den Namen der Firma Steinway?",
          "answer": "Klaviere"
        },
        {
          "question": "Wie heißt das gitarreähnliche russische Zupfinstrument mit dreieckigem Klangkörper?",
          "answer": "Balalaika"
        },
        {
          "question": "Wie nennt man den Aufbau und die Gestaltung eines Tanzes?",
          "answer": "Choreographie"
        },
        {
          "question": "Welcher Psalm liegt dem Lied \"Macht hoch die Tür\" zugrunde?",
          "answer": "Psalm 24, 7 - 10"
        },
        {
          "question": "Welcher Stil wurde Picasso zugeordnet?",
          "answer": "Surrealismus"
        },
        {
          "question": "Wer schrieb \"Robinson Crusoe\"?",
          "answer": "Daniel Defoe"
        },
        {
          "question": "Wer erfand den Indischen Untersee-Prinzen \"Kaptäin Nemo\"?",
          "answer": "Jules Verne"
        },
        {
          "question": "Wie nennt man der Schotten liebstes Musikinstrument?",
          "answer": "Dudelsack"
        },
        {
          "question": "Welcher bekannte Sänger aus den Niederlanden hat das Lied \"Mama\" gesungen?",
          "answer": "Heintje"
        },
        {
          "question": "Wie nennt man eine hohe Männersingstimme beim Singen?",
          "answer": "Tenor / Falsett"
        }
      ]
    },
    {
      "name": "Natur",
      "questions": [
        {
          "question": "Aus welcher Substanz besteht das Körpergerüst von Käfern und Krebsen?",
          "answer": "Chitin"
        },
        {
          "question": "Was ist das größte arktisch Raubtier?",
          "answer": "Eisbär"
        },
        {
          "question": "Was ist die einzige europäische Echse, die keine Beine hat?",
          "answer": "Blindschleiche"
        },
        {
          "question": "Welche Vögel legen ihre Eier in fremde Nester?",
          "answer": "Kuckuck"
        },
        {
          "question": "Aus welcher Bohne wird Fleischersatz gemacht?",
          "answer": "Soja"
        },
        {
          "question": "Welches Medikament gewinnt man aus Schimmelpilz?",
          "answer": "Penicillin"
        },
        {
          "question": "Wie nennt man Bäume, die in jahrelanger Arbeit klein gehalten werden?",
          "answer": "Bonsai"
        },
        {
          "question": "Wie heißen die flugunfähigen Vögel, die nur auf Neuseeland leben?",
          "answer": "Kiwi"
        },
        {
          "question": "Wie viele Nasenlöcher hat ein Pottwal?",
          "answer": "1"
        },
        {
          "question": "Welche Bäume können mehr als 4000 Jahre alt werden?",
          "answer": "Mammutbäume"
        }
      ]
    },
    {
      "name": "Jesus",
      "questions": [
        {
          "question": "Wie alt war Jesus als er zum ersten Mal im Tempel \"aufgefallen\" ist?",
          "answer": "12"
        },
        {
          "question": "Wer kam des Nachts zu Jesus und stellte Fragen?",
          "answer": "Nikodemus"
        },
        {
          "question": "Welches Tier nannte Jesus in Verbindung mit einem Nadelöhr?",
          "answer": "Kamel"
        },
        {
          "question": "Mit welchem Korn verglich Jesus das Reich Gottes?",
          "answer": "Senfkorn"
        },
        {
          "question": "Zum wem hat Jesus gesagt, dass auch Kinder zu ihm kommen dürfen?",
          "answer": "Jünger"
        },
        {
          "question": "Wen hat Jesus aus dem Tempel geworfen?",
          "answer": "Pharisäer und Händler"
        },
        {
          "question": "In welchem Gewässer (Fluss oder See) wurde Jesus getauft?",
          "answer": "Jordan"
        },
        {
          "question": "Wer regierte in Israel, als Jesus geboren wurde?",
          "answer": "Herodes"
        },
        {
          "question": "Wie heißen die vier Evangelien, die über Jesus berichten?",
          "answer": "Mathhäus, Markus, Lukas und Johannes"
        },
        {
          "question": "Wie alt wurde Jesus?",
          "answer": "Ungefähr 30"
        }
      ]
    }
  ],
  [
    {
      "name": "Altes Testament",
      "questions": [
        {
          "question": "Wie war die Erde, bevor Gott das Licht geschaffen hat?",
          "answer": "Wüst und leer"
        },
        {
          "question": "Was schwebte auf dem Wasser?",
          "answer": "Der Geist Gottes"
        },
        {
          "question": "Was sagte Gott am ersten Schöpfungstag?",
          "answer": "Es werde Licht"
        },
        {
          "question": "Was schuf Gott am zweiten Schöpfungstag?",
          "answer": "Den Himmel"
        },
        {
          "question": "Stimmt es das Gott am vierten Schöpfungstag Sonne, Mond und Sterne schuf?",
          "answer": "Ja"
        },
        {
          "question": "Welche Tiere machte Gott am fünften Schöpfungstag?",
          "answer": "Wassertiere und Vögel"
        },
        {
          "question": "Welche beiden besonderen Bäume standen mitten im Garten Eden?",
          "answer": "Der Baum des Lebens und der Baum der Erkenntnis des Guten und Bösen"
        },
        {
          "question": "Was konnten Adam und Eva unterscheiden, nachdem sie eine Frucht vom Baum des Lebens gegessen hatten?",
          "answer": "Gut und Böse"
        },
        {
          "question": "Was antwortete Kain auf die Frage Gottes: Wo ist dein Bruder Abel?",
          "answer": "Ich Weiß nicht; soll ich meines Bruders Hüter sein"
        },
        {
          "question": "Warum erhielt Kain an seinem Körper ein Zeichen von Gott",
          "answer": "Das Zeichen verhinderte, dass Kain getötet werden konnte."
        },
        {
          "question": "Wie alt war Noah, als er zum ersten Mal erwähnt wird?",
          "answer": "500 Jahre"
        },
        {
          "question": "Aus welchen Holz wurde die Arche gebaut?",
          "answer": "Tannenholz"
        },
        {
          "question": "Wie viele Tage regnete es sintflutartig?",
          "answer": "40 Tage und 40 Nächte"
        },
        {
          "question": "Gott sagte: Denn das Dichten und Trachten des menschlichen Herzens _________ .",
          "answer": "ist böse von Jugend auf"
        },
        {
          "question": "Warum trennten sich Abraham und sein Neffe Lot?",
          "answer": "Die Hirten von Abraham und Lot stritten sich, weil das Weideland zu klein für beide Herden war."
        },
        {
          "question": "Im Alter von 99 Jahren erhielt Abraham seinen Namen von Gott. Wie hieß Abraham vorher?",
          "answer": "Abram"
        },
        {
          "question": "Was träumte Jakob, als er auf dem Weg nach Haran war, um vor Esau zu fliehen",
          "answer": "er träumte von einer Leiter, die bis zum Himmel reichte, auf der die Engel auf- und abstiegen"
        },
        {
          "question": "Wie hieß der Schwiegervater von Jakob?",
          "answer": "Laban"
        },
        {
          "question": "Wie lange diente Jakob bei Laban?",
          "answer": "20 Jahre"
        },
        {
          "question": "Wie hießen die ersten beiden Söhne Josefs?",
          "answer": "Manasse und Ephraim"
        },
        {
          "question": "Welcher Bruder blieb als Pfand in Ägypten, während die anderen Brüder Benjamin holen sollten?",
          "answer": "Simeon"
        },
        {
          "question": "Welcher der Söhne Jakobs ist der Vorfahre Jesus Christus?",
          "answer": "Juda"
        },
        {
          "question": "Nenne die 13 Söhne von Jakob",
          "answer": "Ruben, Simeon, Levi, Juda, Sebulon, Issaschaar, Dan, Gad, Asser, Naftali, Josef und Benjamin"
        },
        {
          "question": "Wie viele Jahre hatte das Volk in Ägypten gelebt? über 200, 300 oder 400 Jahre?",
          "answer": "430 Jahre"
        },
        {
          "question": "Ergänze, was Mose zu den Israeliten sagte: Der Herr wird für euch _____, und ihr werdet stille sein.",
          "answer": "streiten"
        },
        {
          "question": "Wer war zusammen mit seinen Söhnen Priester in der Stiftshütte?",
          "answer": "Aaron"
        },
        {
          "question": "Welche beiden Kundschafter waren für die Landeinahme Kanaans, weil sie Gott vertrauten?",
          "answer": "Josua und Kaleb"
        },
        {
          "question": "Zu wem sagte Mose: Sei getrost und unverzagt.",
          "answer": "Zu Josua, den Gott zu seinem Nachfolger bestimmt hatte."
        },
        {
          "question": "Wie viel Könige waren besiegt worden bis Josua mit Israel das ganze Land Kanaan eingenommen hatte: 23, 33 oder 43?",
          "answer": "33 Könige und ihre Armeen"
        },
        {
          "question": "Wo wurde die Stiftshütte mit endgültigem Sitz aufgebaut: in Silo, in Rama, in Hebron oder in Jerusalem? ",
          "answer": "in Silo"
        },
        {
          "question": "Josua sagte: Ich aber und mein Haus ___________ .",
          "answer": "...wollen dem Herrn dienen"
        },
        {
          "question": "Wer wurde durch einen Engel zum Richter berufen",
          "answer": "Gideon"
        },
        {
          "question": "Wie hieß der erste Richter Israels: Samuel, Simson, Jeftah oder Othniel?",
          "answer": "Othniel"
        },
        {
          "question": "Wie hieß das Mädchen in das Simson sich verliebte?",
          "answer": "Delila"
        },
        {
          "question": "Wem gehöhrten die Gersten- und Weizenfelder, auf denen Rut Ähren lies",
          "answer": "Boas"
        },
        {
          "question": "Wie hießen die Eltern von Samuel?",
          "answer": "Hanna und Elkana"
        },
        {
          "question": "Samuel sagte: Ein Mensch sieht, was vor Augen ist; der Herr aber __________ .",
          "answer": "...sieht das Herz an"
        },
        {
          "question": "Welchen neuen Namen erhielt die von David eroberte Stadt Jebus?",
          "answer": "Jerusalem"
        },
        {
          "question": "Wer half Jeremia die Worte Gottes auf eine Schriftrolle zu schreiben",
          "answer": "Baruch"
        },
        {
          "question": "Wie hieß der Pflegevater von Ester",
          "answer": "Mordechai"
        }
      ]
    },
    {
      "name": "Neues Testament",
      "questions": [
        {
          "question": "Wie hießen die Eltern von Johannes dem Täufer",
          "answer": "Zacharias und Elisabeth"
        },
        {
          "question": "Wie erfuhr Josef, das Herodes das Jesuskind töten wollte?",
          "answer": "Durch einen Engel"
        },
        {
          "question": "Wie lange hatte Jesus in der Wüste gefastet, bevor ihn Satan versuchte?",
          "answer": "40 Tage und 40 Nächte"
        },
        {
          "question": "Was sollte Jesus bei der ersten Versuchung des Satans tun?",
          "answer": "Steine zu Brot machen"
        },
        {
          "question": "Was geschah, als Satan aufgab und er Jesus verließ?",
          "answer": "Die Engel kamen zu Jesus und dienten ihm"
        },
        {
          "question": "Welchen Namen gab Jesus dem Simon Petrus?",
          "answer": "Kephas, d.h. Fels"
        },
        {
          "question": "Jesus sagte: Ich bin gekommen, die Sünder zu rufen und nicht _______ .",
          "answer": "die Gerechten"
        },
        {
          "question": "Wie hießen die beiden Ihr seid... -Worte der Bergpredigt?",
          "answer": "Ihr seid das Salz der Erde und Ihr seid das Licht der Welt."
        },
        {
          "question": "Wonach sollten wir zuerst trachten?",
          "answer": "Nach dem Reich Gottes"
        },
        {
          "question": "Wie viele Brote und Fische reichten für die Speißung von mehr als 5000 Menschen aus?",
          "answer": "5 Brote und 2 Fische"
        },
        {
          "question": "Wie viele Brote hatte Jesus zur Verfügung um über 4000 Menschen satt zu machen?",
          "answer": "Sieben"
        },
        {
          "question": "Jesus sagte ich bin _______ des Lebens. Wer zu mir kommt den wird nicht Hungern.",
          "answer": "...das Brot..."
        },
        {
          "question": "Wie oft Kündigte Jesus den Jüngern sein Leiden und seine Auferstehung an?",
          "answer": "Dreimal"
        },
        {
          "question": "Was sagte Gott bei der Verklärung Jesu?",
          "answer": "Dies ist mein geliebter Sohn, an dem ich Wohlgefallen habe; den sollt ihr hören."
        },
        {
          "question": "Wie hießen die Männer, die Jesus während seiner Verklärung erschienen?",
          "answer": "Moses und Elia"
        },
        {
          "question": "Wie viel sollen wir nach der Aussage Jesu vergeben?",
          "answer": "70-mal siebenmal"
        },
        {
          "question": "Was sagte Jesus, als sie von ihm wissen wollten, was mit der Ehebrecherin nach dem Gesetz zu tun sei?",
          "answer": "Wer unter euch ohne Sünde ist, der werfe den ersten Stein"
        },
        {
          "question": "Jesus sagte: Kommt her zu mir die ihr mühselig und beladen seid;________.",
          "answer": "...ich will euch erquicken"
        },
        {
          "question": "Wen nannte Jesus Schlangen- und Otternbrut?",
          "answer": "Die Pharisäer und Schriftgelehrten"
        },
        {
          "question": "Was wollte Gott den Jüngern im Namen Jesu senden, wenn Jesus nicht mehr bei ihnen wäre?",
          "answer": "Den Tröster, den Heiligen Geist"
        },
        {
          "question": "Welcher Kaiser befahl die Volkszählung",
          "answer": "Kaiser Augustus"
        },
        {
          "question": "Jesus sagte: Alle Dinge sind möglich dem, _____________ .",
          "answer": "der da glaubt"
        },
        {
          "question": "Welche Jünger waren bei der Verklärung Jesu dabei?",
          "answer": "Petrus, Jakobus und Johannes"
        },
        {
          "question": "Wer hatte Gefallen an dem Tod des Stephanus?",
          "answer": "Saulus"
        },
        {
          "question": "In welchem biblischen Buch las der Kämmerer aus Äthopien, als Philippus ihn aufsuchte",
          "answer": "Im Buch Jesaja"
        },
        {
          "question": "Welcher Christ in Damaskus erhielt den Auftrag, zu Saulus zu gehen?",
          "answer": "Hananias"
        },
        {
          "question": "Wozu beauftragte der Heilige Geist Banabas und Saulus in Antiochia",
          "answer": "Zu ersten Missionsreise"
        },
        {
          "question": "Wie viele Missionsreisen hatte Paulus",
          "answer": "Drei"
        },
        {
          "question": "Als Petrus und Johannes in den Tempel gingen, wer saß an den Schönen Toren?",
          "answer": "Ein gelähmter Mann"
        },
        {
          "question": "Jesus sagt: Wer groß sein will; ___________ .",
          "answer": "...der soll ein Diener sein"
        },
        {
          "question": "Jesus sagte: Die Ernte ist Groß, ____________ .",
          "answer": "aber es sind wenige Arbeiter"
        },
        {
          "question": "Zu wem hat Jesus gesagt: Liebst du mich mehr als alle anderen?",
          "answer": "Petrus"
        },
        {
          "question": "Wer von beiden, Petrus oder Johannes, ist zuerst zum Grab gekommen, nach der Auferstehung Christi?",
          "answer": "Johannes"
        },
        {
          "question": "Wachet und Betet damit ________________.",
          "answer": "ihr nicht in Versuchung fallt"
        },
        {
          "question": "Wem gehörte das Grab in das Jesus gelegt wurde?",
          "answer": "Josef von Arimathäa"
        },
        {
          "question": "Wer hat Pilatus gewarnt vor einer falschen Entscheidung?",
          "answer": "Seine Frau"
        },
        {
          "question": "Ich bin der wahre Weinstock und ______________",
          "answer": "der Vater der Weingärtner"
        },
        {
          "question": "Wo steht: Ich bin der Weg, die Wahrheit und das Leben; niemand kommt zum Vater denn durch mich.",
          "answer": "Johannes 14,6"
        },
        {
          "question": "Nach Offenbarung 21, Was sah Johannes?",
          "answer": "Er sah einen neuen Himmel und eine neue Erde"
        },
        {
          "question": "Wie viele Toren hat das neue Jerusalem",
          "answer": "12"
        }
      ]
    }
  ],
  [
    {
      "name": "Allgemeinwissen",
      "questions": [
        {
          "question": "Nenne ein anderes Wort für Kältesteppen",
          "answer": "Tundra"
        },
        {
          "question": "Wie heißt die chemische Formel für Salz?",
          "answer": "NaCl"
        },
        {
          "question": "Wie hiess der erste amerikanische Präsident?",
          "answer": "Washington"
        },
        {
          "question": "Wer erfand die erste wirklich brauchbare Dampfmaschine?",
          "answer": "James Watt"
        },
        {
          "question": "Wer erfand das Schaltgetriebe?",
          "answer": "Leonardo da Vinci"
        },
        {
          "question": "Wie heisst der bekannteste Park Londons?",
          "answer": "Hyde Park"
        },
        {
          "question": "Wo lebten die Inkas?",
          "answer": "Peru"
        },
        {
          "question": "Wann wurde die UNO gegründet?",
          "answer": "1945"
        },
        {
          "question": "Welche Farbe hat die Warnflagge bei Autorennen?",
          "answer": "Gelb"
        },
        {
          "question": "Welcher Vogel kann 50km/h laufen?",
          "answer": "Strauss"
        }
      ]
    },
    {
      "name": "Tiere",
      "questions": [
        {
          "question": "Was ist ein Bison?",
          "answer": "Büffel"
        },
        {
          "question": "Was für ein Tier ist der Koala?",
          "answer": "Beuteltier"
        },
        {
          "question": "Wie heißt die männliche Biene?",
          "answer": "Drohne"
        },
        {
          "question": "Legen sich Pferde zum schlafen hin?",
          "answer": "Ja"
        },
        {
          "question": "Wie viele Zitzen hat das Euter einer Kuh?",
          "answer": "4"
        },
        {
          "question": "Welches ist das einzige Säugetier mit vier Knien?",
          "answer": "Elefant"
        },
        {
          "question": "Wie viele Zähne hat der Blauwahl?",
          "answer": "0"
        },
        {
          "question": "Was speichern Kamele in ihren Höckern?",
          "answer": "Fett"
        },
        {
          "question": "Was für ein Tier ist die Harpyie?",
          "answer": "Raubvogel"
        },
        {
          "question": "Welcher Vogel kann 50km/h laufen?",
          "answer": "Strauss"
        }
      ]
    },
    {
      "name": "Märchen",
      "questions": [
        {
          "question": "Wie hieß die Lokomotive von Jim Knopf?",
          "answer": "Emma"
        },
        {
          "question": "Woran erkennt der Prinz seine Braut? (Aschenputtel)",
          "answer": "Der gläserne Schuh passt."
        },
        {
          "question": "Bei welchem Märchen fallen Goldmünzen vom Himmel?",
          "answer": "Sterntaler"
        },
        {
          "question": "Wie heißt der Glücksvogel in Entenhausen?",
          "answer": "Gustav Gans"
        },
        {
          "question": "Welches Tier steht bei den Bremer Stadtmusikanten in der Mitte?",
          "answer": "Keines, es gibt gar keine Mitte. Esel, Hund, Katze und Hahn."
        }
      ]
    },
    {
      "name": "Bibel",
      "questions": [
        {
          "question": "Wessen Wand wurde durch eine schreibende Hand verunziert?",
          "answer": "Belsazar"
        },
        {
          "question": "Wie viele Menschen überlebten die Sintflut?",
          "answer": "8"
        },
        {
          "question": "Wie hieß die Königin, die Elia verfolgte?",
          "answer": "Isebel"
        },
        {
          "question": "Wen sollen wir segnen?",
          "answer": "Die, die uns verfluchen"
        },
        {
          "question": "Welchen Beruf übte der Mann aus, der Jesus bat seinen Knecht gesund zu machen?",
          "answer": "Soldat"
        }
      ]
    },
    {
      "name": "Bibel",
      "questions": [
        {
          "question": "Wessen Wand wurde durch eine schreibende Hand verunziert?",
          "answer": "Belsazar"
        },
        {
          "question": "Wie viele Menschen überlebten die Sintflut?",
          "answer": "8"
        },
        {
          "question": "Wie hieß die Königin, die Elia verfolgte?",
          "answer": "Isebel"
        },
        {
          "question": "Wen sollen wir segnen?",
          "answer": "Die, die uns verfluchen"
        },
        {
          "question": "Welchen Beruf übte der Mann aus, der Jesus bat seinen Knecht gesund zu machen?",
          "answer": "Soldat"
        }
      ]
    },
    {
      "name": "Erdkunde",
      "questions": [
        {
          "question": "Wie lang ist ein Zentimeter auf einer 1:25.000 Karte in Realität?",
          "answer": "250m"
        },
        {
          "question": "Wie heißt der höchste Berg Europas?",
          "answer": "Montblanc"
        },
        {
          "question": "Wie heißen die stark verzweigten Meeresbuchten an der norwegischen Küste?",
          "answer": "Fjorde"
        },
        {
          "question": "Welches Gebirge trennt Europa und Asien?",
          "answer": "Ural"
        },
        {
          "question": "Wie viele Bundesländer hat Deutschland?",
          "answer": "16"
        }
      ]
    },
    {
      "name": "Sport",
      "questions": [
        {
          "question": "Was ist ein Dekathlon?",
          "answer": "Zehnkampf"
        },
        {
          "question": "Welches Sportgerät wiegt nur 2.5 Gramm?",
          "answer": "Ping Pong Ball"
        },
        {
          "question": "Welches ist die letzte Disziplin beim Zehnkampf?",
          "answer": "1500m Lauf"
        },
        {
          "question": "Welcher Boxer wurde erstmals durch einen unterklassigen Gegner besiegt?",
          "answer": "Muhammed Ali"
        },
        {
          "question": "Wie heisst das Fussballstadion von Real Madrid?",
          "answer": "Santiago Bernabéu"
        },
        {
          "question": "Was symbolisieren die fünf Ringe der Olympiafahne?",
          "answer": "Die 5 Kontinente"
        },
        {
          "question": "Wie nennt man eine Reitsport-Mannschaft?",
          "answer": "Crew"
        },
        {
          "question": "Zu welcher Sportart gehört der Begriff „Damengambil“?",
          "answer": "Schach"
        },
        {
          "question": "Wer wurde fünfmal Formal-1 Weltmeister?",
          "answer": "Juan Manuel Fangio"
        },
        {
          "question": "Joe DiMaggio war der Ehemann von Marilyn Monroe und Spitzensportler in welcher Sportart?",
          "answer": "Base-Ball"
        }
      ]
    },
    {
      "name": "Berühmtheiten",
      "questions": [
        {
          "question": "Wer erfand den Blitzableiter?",
          "answer": "Benjamin Franklin"
        },
        {
          "question": "Wer bekam den Nobelpreis zwei Mal?",
          "answer": "Marie Curie"
        },
        {
          "question": "Welcher Regisseur ist bekannt dafür, dass er in seinen eigenen Filmen jeweils selber kurz auftritt?",
          "answer": "Alfred Hitchcock"
        },
        {
          "question": "Wer schrieb das Kinderbuch „Pippi Langstrumpf“?",
          "answer": "Astrid Lindgren"
        },
        {
          "question": "Welcher amerikanische Präsident billigte den Abwurf der Hiroshima-Bombe?",
          "answer": "Harry S. Truman"
        },
        {
          "question": "Welcher Tennisspieler gewann als jüngster Spieler in Wimbledon?",
          "answer": "Boris Becker"
        },
        {
          "question": "Wer war Dirigent bei der Erstaufführung der Oper “Die Zauberflöte“?",
          "answer": "Mozart"
        },
        {
          "question": "Wie heisst der aus Jamaika stammende Begründer der Reggae-Musik?",
          "answer": "Bob Marley"
        },
        {
          "question": "Wer malte das Bild “Die sixtinische Madonna“?",
          "answer": "Raffael"
        },
        {
          "question": "Welcher US-Präsident erhielt den Pulitzer-Preis?",
          "answer": "John F. Kennedy"
        }
      ]
    },
    {
      "name": "Lehren",
      "questions": [
        {
          "question": "Lehre des Glaubens",
          "answer": "Dogmatik"
        },
        {
          "question": "Lehre des Schalls",
          "answer": "Akustik"
        },
        {
          "question": "Lehre des Wetters",
          "answer": "Meteorologie"
        },
        {
          "question": "Lehre des Altertums",
          "answer": "Archäologie"
        },
        {
          "question": "Lehre der Schiffahrt",
          "answer": "Nautik"
        },
        {
          "question": "Lehre der Sternenkunde",
          "answer": "Astronomie"
        },
        {
          "question": "Lehre der Zeit",
          "answer": "Chronologie"
        },
        {
          "question": "Lehre des Ackerbaus",
          "answer": "Agronomie"
        },
        {
          "question": "Lehre der Zerlegung",
          "answer": "Anatomie"
        },
        {
          "question": "Lehre der Gottheiten",
          "answer": "Mythologie"
        }
      ]
    },
    {
      "name": "Fremdwörter",
      "questions": [
        {
          "question": "Was ist eine Enzyklika?",
          "answer": "Ein päpstliches Rundschreiben"
        },
        {
          "question": "Ist etwas burlesk, dann ist es ...",
          "answer": "witzig, komisch, spaßig, possenhaft, amüsant"
        },
        {
          "question": "Was bedeutet \"Serif\"?",
          "answer": "Kleiner Querstrich am oberen oder unteren Ende von Buchstaben"
        },
        {
          "question": "Redigieren bedeutet, ...",
          "answer": "... einen Text zu bearbeiten."
        },
        {
          "question": "Was ist eine Reprise?",
          "answer": "Eine Wiederholung in der Musik."
        },
        {
          "question": "Wenn etwas obsolet ist, dann ist es ...",
          "answer": "... veraltet."
        },
        {
          "question": "Wenn sich etwas ergänzt, ist es ...",
          "answer": "... komplementär."
        },
        {
          "question": "Preziosen sind ...",
          "answer": "Kostbarkeiten und Geschmeide"
        },
        {
          "question": "Ein Oxymoron ist ... ",
          "answer": "... die Zusammenstellung zweier sich widersprechender Dinge in einem."
        },
        {
          "question": "Ist man indigniert, ist man ...",
          "answer": "... peinlich berührt."
        }
      ]
    }
  ]
];

export { builtinPools };
