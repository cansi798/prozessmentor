/** Die fünf Zeichen der Prozessanalyse: tun, weitergeben, prüfen, warten, liegen. */
export type Zeichen = 'tun' | 'weg' | 'pruefen' | 'warten' | 'liegen';
export const zeichenName: Record<Zeichen, string> = { tun: 'Arbeiten', weg: 'Weitergeben', pruefen: 'Prüfen', warten: 'Warten', liegen: 'Liegen' };

/** Ein Schritt heute. Drittes Feld: 0 = entfällt, Paar = wird ersetzt und läuft digital, fehlt = bleibt. */
export type Schritt = readonly [Zeichen, string, (0 | readonly [Zeichen, string])?];
export interface Ablauf { titel: string; betrieb: string; schritte: readonly Schritt[]; hebel: string }
export interface Branche { id: string; name: string; kurz: string; titel: string; text: string; ablaeufe: readonly Ablauf[]; artikel: string }

/** Alle Betriebe sind erdachte Beispiele, keine Kundenprojekte. Das steht auch sichtbar auf den Seiten. */
export const branchen: readonly Branche[] = [
  {
    id: 'handwerk', name: 'Handwerk', kurz: 'Das Angebot ist raus. Dann Stille.', titel: 'Vom Anruf zur Rechnung, ohne Zettel im Auto.', artikel: 'handwerk-angebot-bis-rechnung',
    text: 'Tagsüber Baustelle, abends Büro. Die meiste Zeit verliert ein Auftrag dort, wo niemand an ihm arbeitet.',
    ablaeufe: [
      { titel: 'Vom Anruf zum Angebot', betrieb: 'Malerbetrieb, sechs Leute', hebel: 'Aufmaß einmal erfassen, direkt am Handy.', schritte: [
        ['tun', 'Anruf auf Zettel notieren', ['tun', 'Anfrage im Handy anlegen']], ['liegen', 'Zettel liegt im Auto', 0], ['tun', 'Aufmaß beim Kunden'], ['weg', 'Zettel ins Büro bringen', 0], ['warten', 'Warten auf den Büroabend', 0], ['tun', 'Maße abtippen', 0], ['tun', 'Angebot schreiben', ['tun', 'Angebot aus Vorlage']], ['weg', 'Angebot schicken'], ['warten', 'Niemand fasst nach', ['weg', 'Erinnerung nach fünf Tagen']]] },
      { titel: 'Von der Baustelle zur Rechnung', betrieb: 'Elektrobetrieb, neun Leute', hebel: 'Zeiten und Material am selben Tag eintragen.', schritte: [
        ['tun', 'Arbeit erledigen'], ['tun', 'Stunden auf Papier', ['tun', 'Stunden im Handy']], ['liegen', 'Zettel sammeln bis Freitag', 0], ['weg', 'Stapel ins Büro', 0], ['pruefen', 'Schrift entziffern', 0], ['warten', 'Rückruf beim Monteur', 0], ['tun', 'Rechnung schreiben', ['tun', 'Rechnung aus den Zeiten']], ['weg', 'Rechnung schicken'], ['pruefen', 'Zahlung von Hand abgleichen', ['pruefen', 'Zahlung wird zugeordnet']]] },
    ],
  },
  {
    id: 'gastronomie', name: 'Gastronomie', kurz: 'Das Telefon klingelt mitten im Service.', titel: 'Der Tisch ist gebucht. Das Telefon bleibt still.', artikel: 'gastronomie-reservierung-und-bestellung',
    text: 'Im Service zählt jeder Weg. Wer weniger läuft und weniger ruft, hat mehr Zeit für den Gast.',
    ablaeufe: [
      { titel: 'Eine Reservierung annehmen', betrieb: 'Restaurant mit 60 Plätzen', hebel: 'Ein Kalender statt Buch, Telefon und Postfach.', schritte: [
        ['warten', 'Telefon klingelt im Service', 0], ['tun', 'Ins Buch schreiben', ['tun', 'Gast bucht online']], ['pruefen', 'Mit den Mails abgleichen', 0], ['weg', 'Buch an die Theke', 0], ['pruefen', 'Tisch zuteilen'], ['warten', 'Ungewiss, ob der Gast kommt', ['weg', 'Erinnerung am Vortag']], ['tun', 'Gast empfangen']] },
      { titel: 'Vom Einkauf bis ins Regal', betrieb: 'Café mit zwei Filialen', hebel: 'Feste Mindestmengen statt Bauchgefühl.', schritte: [
        ['pruefen', 'Regal ablaufen', ['pruefen', 'Mindestmenge prüfen']], ['tun', 'Liste von Hand', 0], ['weg', 'Bei drei Händlern anrufen', ['weg', 'Liste digital bestellen']], ['warten', 'Rückruf abwarten', 0], ['pruefen', 'Lieferung prüfen'], ['liegen', 'Lieferschein in die Schublade', ['tun', 'Lieferschein fotografieren']], ['weg', 'Ordner zur Steuerberatung', 0]] },
    ],
  },
  {
    id: 'praxen', name: 'Arzt- & Therapiepraxen', kurz: 'Drei Leitungen, eine Person am Empfang.', titel: 'Der Empfang atmet auf.', artikel: 'praxis-empfang-entlasten',
    text: 'Patienten warten am Telefon, im Wartezimmer und auf Rezepte. Vieles davon lässt sich am Empfang lösen.',
    ablaeufe: [
      { titel: 'Einen Termin vergeben', betrieb: 'Physiotherapie, fünf Behandelnde', hebel: 'Standardtermine online, Sonderfälle am Telefon.', schritte: [
        ['warten', 'Leitung ist besetzt', 0], ['weg', 'Rückruf vom Band', 0], ['tun', 'Termin suchen', ['tun', 'Termin online wählen']], ['weg', 'Termin am Telefon durchgeben', ['weg', 'Bestätigung kommt sofort']], ['warten', 'Ungewiss, ob der Patient kommt', ['weg', 'Erinnerung am Vortag']], ['tun', 'Behandeln']] },
      { titel: 'Ein neuer Patient kommt an', betrieb: 'Hausarztpraxis', hebel: 'Den Bogen vor dem Termin ausfüllen lassen.', schritte: [
        ['tun', 'Papierbogen ausfüllen', ['tun', 'Bogen vorab zu Hause']], ['warten', 'Im Wartezimmer sitzen', 0], ['pruefen', 'Schrift entziffern', 0], ['tun', 'Daten abtippen', 0], ['pruefen', 'Angaben kurz prüfen'], ['liegen', 'Papier abheften', 0], ['tun', 'Patient aufrufen']] },
    ],
  },
  {
    id: 'kanzleien', name: 'Steuer & Recht', kurz: '„Es fehlt noch ein Beleg.“', titel: 'Unterlagen da. Frist im Griff.', artikel: 'kanzlei-unterlagen-und-fristen',
    text: 'Die Facharbeit ist selten das Problem. Es sind die Unterlagen, die in fünf Mails kommen.',
    ablaeufe: [
      { titel: 'Unterlagen einsammeln', betrieb: 'Steuerkanzlei, acht Leute', hebel: 'Eine Liste, ein Ablageort, eine automatische Erinnerung.', schritte: [
        ['weg', 'Liste per Mail schicken', ['weg', 'Liste im Mandantenportal']], ['warten', 'Mandant sucht Belege'], ['weg', 'Fünf Mails mit Anhang', 0], ['tun', 'Anhänge umbenennen', 0], ['pruefen', 'Was fehlt noch?', ['pruefen', 'Fehlendes ist markiert']], ['warten', 'Nachfragen und warten', ['weg', 'Erinnerung läuft mit']], ['tun', 'Erklärung bearbeiten']] },
      { titel: 'Ein neues Mandat starten', betrieb: 'Anwaltskanzlei, vier Leute', hebel: 'Alle Angaben einmal erfassen, überall nutzen.', schritte: [
        ['tun', 'Anruf notieren', ['tun', 'Anfrageformular lesen']], ['warten', 'Rückruf verpasst', 0], ['pruefen', 'Konflikt prüfen'], ['tun', 'Vollmacht tippen', ['tun', 'Vollmacht aus Vorlage']], ['weg', 'Brief hin und zurück', ['weg', 'Digital unterschreiben']], ['liegen', 'Akte wartet auf Anlage', 0], ['tun', 'Erstberatung']] },
    ],
  },
  {
    id: 'onlineshops', name: 'Onlineshops', kurz: '„Wo ist mein Paket?“', titel: 'Die Antwort ist da, bevor jemand fragt.', artikel: 'onlineshop-versand-und-retouren',
    text: 'Zwischen Kaufen und Auspacken liegen viele kleine Handgriffe. Jeder einzelne wiederholt sich bei jeder Bestellung.',
    ablaeufe: [
      { titel: 'Von der Bestellung zum Paket', betrieb: 'Shop für Kaffee, drei Leute', hebel: 'Adresse und Bestand nie zweimal tippen.', schritte: [
        ['tun', 'Bestellung ausdrucken', 0], ['pruefen', 'Bestand im Regal suchen', ['pruefen', 'Bestand steht im Shop']], ['tun', 'Adresse abtippen', ['tun', 'Etikett aus der Bestellung']], ['tun', 'Paket packen'], ['liegen', 'Kartons warten auf Abholung'], ['weg', 'Versandmail schreiben', ['weg', 'Versandmail mit Link']], ['warten', '„Wo ist mein Paket?“', 0], ['tun', 'Nachforschen und antworten', 0]] },
      { titel: 'Eine Rücksendung abwickeln', betrieb: 'Modeshop, fünf Leute', hebel: 'Den Grund gleich mit abfragen.', schritte: [
        ['weg', 'Kundin fragt per Mail', ['tun', 'Kundin meldet Retoure an']], ['warten', 'Antwort am nächsten Tag', 0], ['tun', 'Etikett von Hand', 0], ['liegen', 'Paket ohne Namen im Lager', 0], ['pruefen', 'Ware prüfen'], ['tun', 'Geld erstatten'], ['tun', 'Bestand nachtragen', ['tun', 'Bestand stimmt wieder']]] },
    ],
  },
  {
    id: 'friseur-beauty', name: 'Friseur & Beauty', kurz: 'Sie will buchen. Es ist zu.', titel: 'Der nächste Termin, auch nach Feierabend.', artikel: 'friseur-termine-und-ausfaelle',
    text: 'Mit der Schere in der Hand geht niemand ans Telefon. Muss auch niemand.',
    ablaeufe: [
      { titel: 'Einen Termin buchen', betrieb: 'Salon mit vier Stühlen', hebel: 'Buchen, wenn die Kundin Zeit hat.', schritte: [
        ['warten', 'Salon ist zu', 0], ['weg', 'Kundin ruft wieder an', 0], ['tun', 'Föhn aus, Telefon ran', ['tun', 'Kundin bucht online']], ['pruefen', 'Im Buch blättern', 0], ['tun', 'Mit Bleistift eintragen', 0], ['warten', 'Denkt sie an den Termin?', ['weg', 'Erinnerung am Vortag']], ['tun', 'Haare schneiden'], ['weg', 'Folgetermin offen', ['weg', 'Folgetermin gleich mitgeben']]] },
      { titel: 'Farbe nachbestellen', betrieb: 'Salon mit zwei Filialen', hebel: 'Verbrauch gleich beim Mischen festhalten.', schritte: [
        ['liegen', 'Tube ist leer', ['pruefen', 'Mindestmenge erreicht']], ['weg', 'Zuruf durch den Salon', 0], ['tun', 'Zettel an der Kasse', 0], ['weg', 'Bestellen'], ['warten', 'Kundin muss umbuchen', 0], ['tun', 'Ware einräumen']] },
    ],
  },
  {
    id: 'kosmetik-nagelstudios', name: 'Kosmetik & Nagelstudios', kurz: 'Absage. Lücke im Kalender.', titel: 'Abgesagt heißt nicht leer.', artikel: 'kosmetik-absagen-und-warteliste',
    text: 'Eine Stunde ohne Kundin holt niemand nach. Eine gute Warteliste schon eher.',
    ablaeufe: [
      { titel: 'Eine Absage auffangen', betrieb: 'Nagelstudio, zwei Plätze', hebel: 'Die Warteliste arbeitet, während Sie behandeln.', schritte: [
        ['weg', 'Absage per Nachricht', ['weg', 'Absage über den Terminlink']], ['liegen', 'Nachricht ungelesen', 0], ['tun', 'Kalender ändern', 0], ['tun', 'Liste durchtelefonieren', ['weg', 'Warteliste wird informiert']], ['warten', 'Auf Rückrufe warten', 0], ['tun', 'Neue Kundin behandeln']] },
      { titel: 'Eine Behandlung vorbereiten', betrieb: 'Kosmetikstudio', hebel: 'Fragen klären, bevor die Kundin sitzt.', schritte: [
        ['weg', 'Kundin fragt vorab', 0], ['tun', 'Jedes Mal neu antworten', ['weg', 'Hinweise in der Bestätigung']], ['tun', 'Bogen im Studio ausfüllen', ['tun', 'Bogen vorab am Handy']], ['warten', 'Behandlung beginnt später', 0], ['pruefen', 'Angaben prüfen'], ['tun', 'Behandeln'], ['liegen', 'Karteikarte suchen', 0]] },
    ],
  },
  {
    id: 'kfz-werkstatt', name: 'Kfz-Werkstatt', kurz: 'Das Auto steht auf der Bühne. Das Teil fehlt.', titel: 'Bühne frei, Auto fertig.', artikel: 'kfz-werkstatt-annahme-und-freigabe',
    text: 'Eine belegte Bühne ohne Arbeit ist der teuerste Parkplatz im Betrieb.',
    ablaeufe: [
      { titel: 'Von der Annahme zur Abholung', betrieb: 'Freie Werkstatt, fünf Leute', hebel: 'Freigabe per Nachricht, mit Foto.', schritte: [
        ['tun', 'Auto annehmen'], ['tun', 'Auftragszettel schreiben', ['tun', 'Auftrag am Tablet']], ['pruefen', 'Fehler suchen'], ['weg', 'Kunden anrufen', ['weg', 'Foto und Preis schicken']], ['warten', 'Keiner geht ran', 0], ['liegen', 'Auto blockiert die Bühne', 0], ['tun', 'Reparieren'], ['weg', 'Wieder anrufen', ['weg', 'Nachricht: Auto ist fertig']]] },
      { titel: 'Ein Ersatzteil beschaffen', betrieb: 'Karosseriebetrieb', hebel: 'Teile bestellen, bevor das Auto kommt.', schritte: [
        ['pruefen', 'Teil erst am Auto klären', ['pruefen', 'Teil bei der Anfrage klären']], ['weg', 'Drei Händler anrufen', ['weg', 'Preise online vergleichen']], ['warten', 'Rückruf abwarten', 0], ['tun', 'Bestellen'], ['warten', 'Lieferung abwarten'], ['liegen', 'Teil ohne Zuordnung', ['tun', 'Teil dem Auftrag zuordnen']], ['tun', 'Einbauen']] },
    ],
  },
  {
    id: 'einzelhandel', name: 'Einzelhandel', kurz: 'Im Regal eine Lücke. Im Lager auch.', titel: 'Da, wenn jemand danach greift.', artikel: 'einzelhandel-bestand-und-bestellung',
    text: 'Wer weiß, was da ist, muss nicht suchen, nicht raten und nicht vertrösten.',
    ablaeufe: [
      { titel: 'Ware nachbestellen', betrieb: 'Buchladen, drei Leute', hebel: 'Die Kasse kennt den Bestand.', schritte: [
        ['tun', 'Verkaufen'], ['liegen', 'Lücke fällt niemandem auf', 0], ['pruefen', 'Regale abends ablaufen', ['pruefen', 'Kasse meldet Bestand']], ['tun', 'Liste schreiben', 0], ['tun', 'Liste abtippen', ['tun', 'Vorschlag bestätigen']], ['weg', 'Bestellen'], ['warten', 'Kunde kommt umsonst', 0], ['tun', 'Einräumen']] },
      { titel: 'Eine Kundenbestellung', betrieb: 'Fahrradladen', hebel: 'Bescheid geben, ohne daran denken zu müssen.', schritte: [
        ['tun', 'Wunsch auf Zettel', ['tun', 'Wunsch an der Kasse erfassen']], ['liegen', 'Zettel klebt am Bildschirm', 0], ['weg', 'Bestellen'], ['warten', 'Lieferung abwarten'], ['pruefen', 'Für wen war das?', 0], ['weg', 'Kunden anrufen', ['weg', 'Nachricht: Ihre Ware ist da']], ['tun', 'Übergeben']] },
    ],
  },
  {
    id: 'hausverwaltung', name: 'Immobilien & Hausverwaltung', kurz: 'Der Hahn tropft. Drei Leute wissen davon.', titel: 'Gemeldet. Beauftragt. Erledigt.', artikel: 'hausverwaltung-schaden-und-handwerker',
    text: 'Eine Schadensmeldung hat viele Beteiligte. Alle fragen dasselbe: Wie ist der Stand?',
    ablaeufe: [
      { titel: 'Ein Schaden wird gemeldet', betrieb: 'Hausverwaltung, 400 Wohnungen', hebel: 'Ein Vorgang, den alle Beteiligten sehen.', schritte: [
        ['weg', 'Mieterin ruft an', ['tun', 'Meldung mit Foto']], ['tun', 'Notiz schreiben', 0], ['warten', 'Rückfrage: Welche Wohnung?', 0], ['weg', 'Handwerker anrufen', ['weg', 'Auftrag mit allen Angaben']], ['warten', 'Termin abstimmen', ['tun', 'Termin direkt vereinbaren']], ['tun', 'Reparieren'], ['weg', '„Wie ist der Stand?“', 0], ['pruefen', 'Rechnung prüfen']] },
      { titel: 'Eine Wohnung neu vermieten', betrieb: 'Maklerbüro, drei Leute', hebel: 'Besichtigungen bündeln, Fragen vorab klären.', schritte: [
        ['tun', 'Anfragen einzeln lesen', ['pruefen', 'Häufige Fragen vorab klären']], ['weg', 'Termine hin und her', ['tun', 'Termin online wählen']], ['tun', 'Besichtigung'], ['weg', 'Unterlagen per Mail', ['weg', 'Unterlagen sicher hochladen']], ['warten', 'Es fehlt ein Nachweis', 0], ['pruefen', 'Unterlagen prüfen'], ['tun', 'Vertrag schließen']] },
    ],
  },
  {
    id: 'fitness-kurse', name: 'Fitness & Kurse', kurz: 'Kurs voll? Steht auf der Liste am Tresen.', titel: 'Der Kurs füllt sich von selbst.', artikel: 'fitness-kurse-buchen-und-verwalten',
    text: 'Wer Kurse gibt, will auf der Matte stehen und keine Listen pflegen.',
    ablaeufe: [
      { titel: 'Einen Kursplatz vergeben', betrieb: 'Yogastudio, zwei Räume', hebel: 'Freie Plätze zeigen, Warteliste nachrücken lassen.', schritte: [
        ['weg', 'Frage: Ist noch Platz?', 0], ['liegen', 'Nachricht wartet bis abends', 0], ['tun', 'Liste ergänzen', ['tun', 'Platz online buchen']], ['weg', 'Absage kurz vorher', ['weg', 'Absage per Klick']], ['warten', 'Platz bleibt leer', ['weg', 'Warteliste rückt nach']], ['tun', 'Kurs geben'], ['pruefen', 'Zehnerkarte abstempeln', ['pruefen', 'Karte zählt mit']]] },
      { titel: 'Ein neues Mitglied', betrieb: 'Fitnessstudio', hebel: 'Vertrag und Einweisung in einem Zug.', schritte: [
        ['tun', 'Papiervertrag ausfüllen', ['tun', 'Vertrag am Tablet']], ['tun', 'Daten abtippen', 0], ['liegen', 'Vertrag in den Ordner', 0], ['weg', 'Termin zur Einweisung suchen', ['weg', 'Einweisung gleich buchen']], ['tun', 'Einweisung'], ['pruefen', 'Nach vier Wochen nachfragen']] },
    ],
  },
  {
    id: 'dienstleistungen', name: 'Agenturen & Dienstleister', kurz: 'Anfrage da. Wer antwortet?', titel: 'Eine Anfrage. Eine Antwort. Ein Termin.', artikel: 'dienstleister-anfrage-bis-freigabe',
    text: 'Im gemeinsamen Postfach denkt jeder, jemand anderes kümmert sich.',
    ablaeufe: [
      { titel: 'Eine Anfrage beantworten', betrieb: 'Werbeagentur, sieben Leute', hebel: 'Eine Person, eine Frist, eine Übersicht.', schritte: [
        ['liegen', 'Mail im Sammelpostfach', ['weg', 'Anfrage hat gleich eine Person']], ['weg', '„Machst du das?“', 0], ['warten', 'Keiner antwortet', 0], ['tun', 'Angaben nachfragen', ['pruefen', 'Eckdaten stehen im Formular']], ['tun', 'Erstgespräch'], ['tun', 'Angebot schreiben', ['tun', 'Angebot aus Bausteinen']], ['weg', 'Angebot schicken']] },
      { titel: 'Einen Entwurf freigeben', betrieb: 'Grafikbüro, drei Leute', hebel: 'Kommentare an einem Ort, eine Version gilt.', schritte: [
        ['weg', 'Entwurf per Mail', ['weg', 'Link zum Entwurf']], ['warten', 'Rückmeldung in vier Mails', ['pruefen', 'Kommentare direkt am Entwurf']], ['pruefen', 'Welche Version gilt?', 0], ['tun', 'Korrigieren'], ['warten', 'Freigabe am Telefon', ['weg', 'Freigabe per Klick']], ['tun', 'Ausliefern']] },
    ],
  },
];
export type BranchenId = string;
/** Eigene Fragen je Branche für den Prozess-Check stehen in `src/check/fragen.ts`. */
export const zaehle = (a: Ablauf) => {
  const danach = a.schritte.flatMap(([z, , neu]) => (neu === 0 ? [] : [neu ? neu[0] : z]));
  const halt = (l: readonly string[]) => l.filter((z) => z === 'warten' || z === 'liegen').length;
  return { vorher: a.schritte.length, nachher: danach.length, haltVorher: halt(a.schritte.map(([z]) => z)), haltNachher: halt(danach) };
};
