/** Jede Branche aus `branchen.ts` hat eigene Fragen, „andere“ enthält die allgemeinen für alle übrigen Betriebe. */
export type CheckBranche =
  | 'handwerk' | 'onlineshops' | 'friseur-beauty' | 'kosmetik-nagelstudios' | 'dienstleistungen'
  | 'gastronomie' | 'praxen' | 'kanzleien' | 'kfz-werkstatt' | 'einzelhandel' | 'hausverwaltung' | 'fitness-kurse'
  | 'andere';

export const bereiche = [
  'Erreichbarkeit',
  'Kundengewinnung',
  'Kundenerlebnis',
  'Kundenbindung',
  'Digitalisierung',
] as const;

export type Bereich = (typeof bereiche)[number];

export interface Frage {
  bereich: Bereich;
  text: string;
  schritt: string;
  begruendung: string;
  pruefpunkt: string;
}

type Fragenzeile = [text: string, schritt: string, begruendung: string, pruefpunkt: string];
type Fragenpaar = [Fragenzeile, Fragenzeile];
type Fragenfolge = [Fragenpaar, Fragenpaar, Fragenpaar, Fragenpaar, Fragenpaar];

function katalog(paare: Fragenfolge): Frage[] {
  return paare.flatMap((paar, index) => {
    const bereich = bereiche[index];
    return paar.map(([text, schritt, begruendung, pruefpunkt]) => ({
      bereich, text, schritt, begruendung, pruefpunkt,
    }));
  });
}

export const fragenkatalog = {
  handwerk: katalog([
    [
      ['Finden Ihre Kunden Ihre Telefonnummer auf dem Handy sofort?', 'Übernehmen Sie Ihre aktuelle Rufnummer in den Kopf Ihrer Website und verlinken Sie sie für Anrufe.', 'Wer unterwegs sucht, kann direkt anrufen.', 'Öffnen Sie Ihre Startseite am Handy und tippen Sie die Nummer an.'],
      ['Rufen Sie bei verpassten Anrufen wie angekündigt zurück?', 'Nennen Sie auf dem Anrufbeantworter eine Rückruffrist, die Sie einhalten können.', 'Eine klare Frist hilft Kunden einzuschätzen, wann sie mit einer Antwort rechnen können.', 'Hören Sie die Ansage ab und prüfen Sie beim nächsten Rückruf die zugesagte Frist.'],
    ],
    [
      ['Können Interessenten vor der Anfrage erkennen, welche Aufträge Sie annehmen?', 'Ergänzen Sie auf Ihrer Leistungsseite typische Aufträge und Ihr Einsatzgebiet.', 'Interessenten erkennen früher, ob ihr Auftrag zu Ihrem Betrieb passt.', 'Lassen Sie jemanden von außen nach einer typischen Leistung für einen konkreten Ort suchen.'],
      ['Fassen Sie bei offenen Angeboten zum vereinbarten Zeitpunkt nach?', 'Tragen Sie für jedes offene Angebot eine Wiedervorlage in Ihren bestehenden Kalender ein.', 'Ein fester Termin gibt offenen Fragen einen Platz im Tagesgeschäft.', 'Prüfen Sie am nächsten Fälligkeitstag, ob das Angebot mit Kundennamen angezeigt wird.'],
    ],
    [
      ['Wissen Ihre Kunden vor dem Einsatz, was sie vorbereiten müssen?', 'Ergänzen Sie Ihre Terminbestätigung um zwei typische Vorbereitungen, etwa freien Zugang und einen Stellplatz.', 'Ein gemeinsamer Kenntnisstand hilft beim pünktlichen Beginn vor Ort.', 'Lesen Sie die nächste Bestätigung aus Kundensicht und spielen Sie die Ankunft durch.'],
      ['Informieren Sie Ihre Kunden frühzeitig, wenn sich der Einsatz verschiebt?', 'Legen Sie beim Planen fest, wer bei einer Verspätung den Kunden anruft.', 'Kunden können ihren Tag umplanen, sobald sie Bescheid wissen.', 'Prüfen Sie bei der nächsten Verschiebung, wann und durch wen der Kunde informiert wurde.'],
    ],
    [
      ['Sagen Sie Ihren Kunden bei der Übergabe, wann eine Wartung sinnvoll ist?', 'Ergänzen Sie die Übergabe um einen konkreten Wartungshinweis.', 'Der Kunde kann den nächsten Termin passend zur Anlage einplanen.', 'Fragen Sie nach der Übergabe, ob der Kunde den empfohlenen Zeitpunkt nennen kann.'],
      ['Wissen Ihre Kunden nach Abschluss, an wen sie sich bei Fragen wenden können?', 'Ergänzen Sie die Abschlussmail um die passende Telefonnummer oder E-Mail-Adresse.', 'Rückfragen kommen direkt bei der zuständigen Stelle an.', 'Öffnen Sie eine Muster-Abschlussmail und prüfen Sie, ob der Kontakt leicht zu finden ist.'],
    ],
    [
      ['Kann Ihr Team unterwegs die aktuelle Einsatzadresse nachsehen?', 'Hinterlegen Sie die Einsatzadresse im vorhandenen gemeinsamen Kalender beim jeweiligen Termin.', 'Das Team findet auch nach einer Änderung dieselbe Adresse.', 'Öffnen Sie einen Testtermin auf einem Diensthandy und prüfen Sie die Anschrift.'],
      ['Finden Sie Fotos und Maße eines Auftrags an einer Stelle?', 'Legen Sie im vorhandenen Ablageordner je Auftrag einen eindeutig benannten Ordner an.', 'Fotos und Maße bleiben dem richtigen Auftrag zugeordnet.', 'Suchen Sie die letzten Aufmaßfotos anhand der Auftragsnummer.'],
    ],
  ]),
  onlineshops: katalog([
    [
      ['Finden Käufer Ihre Kontaktmöglichkeit auch auf dem Handy schnell?', 'Platzieren Sie den Kontaktlink im Menü und im Fußbereich Ihres Shops.', 'Käufer können vor dem Kauf und bei Problemen schnell Kontakt aufnehmen.', 'Öffnen Sie eine Produktseite am Handy und suchen Sie den Kontaktweg.'],
      ['Sagen Sie Käufern, wann sie mit einer Antwort rechnen können?', 'Tragen Sie Ihre übliche Antwortfrist auf der Kontaktseite ein.', 'Käufer können einschätzen, ob die Antwort rechtzeitig für ihren Kauf kommt.', 'Vergleichen Sie die angegebene Frist mit einer Testanfrage.'],
    ],
    [
      ['Zeigen Sie den Liefertermin vor dem Bezahlen an?', 'Prüfen Sie die Lieferzeitanzeige Ihres Shops und aktivieren Sie sie am Produkt und im Warenkorb.', 'Der Liefertermin beeinflusst, ob eine Bestellung für den Käufer infrage kommt.', 'Legen Sie je einen verfügbaren und einen später lieferbaren Artikel in den Warenkorb.'],
      ['Zeigen Sie die Versandkosten vor dem Bezahlen an?', 'Verlinken Sie die Versandkosten am Produktpreis und zeigen Sie sie im Warenkorb an.', 'Käufer können den Gesamtpreis rechtzeitig einschätzen.', 'Prüfen Sie im Testwarenkorb, ob die Versandkosten vor dem Bezahlschritt verständlich sind.'],
    ],
    [
      ['Können Käufer ihr Paket aus Ihrer Versandmail verfolgen?', 'Fügen Sie den Sendungslink in die vorhandene Versandvorlage ein.', 'Käufer können den Paketstatus selbst prüfen.', 'Öffnen Sie bei einer Testbestellung den Link aus der Versandmail.'],
      ['Finden Käufer bei Ihnen eine verständliche Anleitung zur Rücksendung?', 'Fassen Sie die nötigen Schritte auf einer Seite zusammen und verlinken Sie sie im Fußbereich.', 'Eine klare Reihenfolge erleichtert die Rücksendung.', 'Spielen Sie eine Rücksendung mit der Anleitung vom Einpacken bis zur Abgabe durch.'],
    ],
    [
      ['Können Stammkäufer einen früheren Artikel leicht wiederfinden?', 'Verlinken Sie in der Bestellbestätigung die jeweiligen Produktseiten.', 'Die Bestellmail dient auch später als direkter Weg zum Artikel.', 'Öffnen Sie eine ältere Bestellmail und folgen Sie einem Produktlink.'],
      ['Empfehlen Sie Käufern das passende Zubehör zu ihrem Artikel?', 'Ergänzen Sie auf einer stark genutzten Produktseite einen Link zum passenden Zubehör.', 'Käufer können die Kompatibilität selbst nachvollziehen.', 'Prüfen Sie den Hinweis bei zwei ähnlichen Artikeln mit unterschiedlichem Zubehör.'],
    ],
    [
      ['Übernimmt Ihr Shop den Lagerbestand aus Ihrer vorhandenen Warenverwaltung?', 'Prüfen Sie die Bestandsabgleich-Funktion mit einem einzelnen Artikel.', 'Ein aktueller Bestand hilft, Bestellungen für vergriffene Artikel zu vermeiden.', 'Buchen Sie einen Testabgang und prüfen Sie den angezeigten Bestand im Shop.'],
      ['Füllt Ihr Versandprogramm Adressen aus Bestellungen automatisch aus?', 'Prüfen Sie den vorhandenen Bestellexport und den Adressimport Ihres Versandprogramms.', 'Die Übernahme spart Tipparbeit und beugt Übertragungsfehlern vor.', 'Vergleichen Sie ein Testetikett mit der Adresse aus der Bestellung.'],
    ],
  ]),
  'friseur-beauty': katalog([
    [
      ['Finden Ihre Kunden die aktuellen Öffnungszeiten am Handy?', 'Gleichen Sie die Zeiten auf der Website und in Ihrem öffentlichen Salonprofil ab.', 'Kunden können den Besuch oder Anruf passend planen.', 'Suchen Sie den Salon am Handy kurz vor einem Schließtag.'],
      ['Können Ihre Kunden nach Feierabend einen Folgetermin buchen?', 'Prüfen Sie die Onlinebuchung Ihres Kalenders und verlinken Sie den passenden Service.', 'Kunden können buchen, wenn sie gerade Zeit dafür haben.', 'Buchen Sie außerhalb der Öffnungszeiten einen Testtermin.'],
    ],
    [
      ['Erkennen Neukunden, welche Leistung sie für ihren Wunsch buchen sollen?', 'Ergänzen Sie bei ähnlichen Leistungen jeweils einen kurzen Satz zum Ergebnis.', 'Eine klare Beschreibung hilft bei der Wahl des richtigen Termins.', 'Lassen Sie jemanden einen Termin etwa für einen Ansatz oder eine komplette Farbänderung auswählen.'],
      ['Sehen Neukunden vor der Buchung, was der gewünschte Service ungefähr kostet?', 'Ergänzen Sie bei häufig gebuchten Leistungen die Preisspanne und ihre Gründe.', 'Kunden können den Preis vor der Buchung besser einordnen.', 'Vergleichen Sie die Angaben mit einem typischen Besuch und dem tatsächlich berechneten Preis.'],
    ],
    [
      ['Steht der gebuchte Service in Ihrer Terminbestätigung?', 'Fügen Sie die Leistung und die eingeplante Dauer in Ihre Bestätigung ein.', 'Kunden können ihre Auswahl prüfen und den Besuch einplanen.', 'Öffnen Sie die Bestätigung eines Testtermins mit mehreren Leistungen.'],
      ['Können Kunden einen Termin über die Bestätigung verschieben?', 'Ergänzen Sie in der vorhandenen Vorlage den Umbuchungslink oder die passende Rufnummer.', 'Kunden haben den richtigen Weg zur Umbuchung sofort zur Hand.', 'Versuchen Sie, einen Testtermin allein aus der Bestätigung heraus zu verschieben.'],
    ],
    [
      ['Können Stammkunden denselben Service wie beim letzten Besuch einfach erneut buchen?', 'Geben Sie beim Gehen den direkten Buchungslink zum gerade genutzten Service mit.', 'Kunden müssen die Bezeichnung später nicht selbst suchen.', 'Öffnen Sie den Link und prüfen Sie den vorausgewählten Service.'],
      ['Empfehlen Sie beim Abschied einen passenden Zeitpunkt für den nächsten Besuch?', 'Nennen Sie einen Zeitraum, der zur Frisur oder Behandlung passt.', 'Kunden können den Folgebesuch frühzeitig mit ihrem Alltag abstimmen.', 'Prüfen Sie bei einem typischen Besuch, ob der empfohlene Zeitraum konkret genug ist.'],
    ],
    [
      ['Sehen alle Mitarbeitenden dieselben freien Termine?', 'Führen Sie private Terminnotizen in einem vorhandenen gemeinsamen Salonkalender zusammen.', 'Ein gemeinsamer Stand hilft bei der Vergabe freier Zeiten.', 'Ändern Sie einen Testtermin und öffnen Sie ihn auf einem zweiten Gerät.'],
      ['Versendet Ihr Kalender Terminerinnerungen automatisch?', 'Prüfen Sie die Erinnerungsfunktion mit einem Testtermin und fragen Sie Kunden vorher, ob sie Erinnerungen möchten.', 'Zuverlässige Erinnerungen erleichtern es Kunden, ihren Termin wahrzunehmen.', 'Prüfen Sie Zustellung und Uhrzeit der Erinnerung beim Testtermin.'],
    ],
  ]),
  'kosmetik-nagelstudios': katalog([
    [
      ['Finden Ihre Kunden die Adresse und den richtigen Eingang vor dem ersten Besuch?', 'Ergänzen Sie Ihre Terminbestätigung um Hausnummer, Etage oder Eingang.', 'Ein klarer Anfahrtsweg vermeidet Rückfragen am Termintag.', 'Gehen Sie den Weg vom Gehweg zum Studio anhand der Bestätigung ab.'],
      ['Können Kunden absagen, während Sie behandeln?', 'Nennen Sie einen schriftlichen Absageweg in Ihrer Terminbestätigung.', 'Eine Absage kann rechtzeitig ankommen, auch wenn gerade niemand ans Telefon geht.', 'Senden Sie eine Testabsage und prüfen Sie, wo sie für das Team ankommt.'],
    ],
    [
      ['Können Neukunden vor der Buchung erkennen, ob sie eine Neuanlage oder ein Auffüllen brauchen?', 'Ergänzen Sie bei beiden Leistungen ein Beispiel und den Fall einer Fremdmodellage.', 'Kunden buchen eher die Leistung und Dauer, die sie tatsächlich brauchen.', 'Lassen Sie jemanden mit einer Fremdmodellage den passenden Termin auswählen.'],
      ['Sehen Neukunden, was Extras wie Nageldesign oder Ablösen kosten?', 'Ergänzen Sie diese Extras direkt bei der jeweiligen Leistung in Ihrer Preisliste.', 'Kunden können vorab einschätzen, was ihr Wunsch kostet.', 'Rechnen Sie eine Beispielbehandlung anhand der veröffentlichten Preise durch.'],
    ],
    [
      ['Sagen Sie Kunden vor dem Termin, wie sie sich vorbereiten sollen?', 'Nehmen Sie einen kurzen Vorbereitungshinweis für die jeweilige Behandlung in die Bestätigung auf.', 'Die Behandlung kann wie geplant beginnen, wenn die Vorbereitung klar ist.', 'Vergleichen Sie die Bestätigungen zweier Behandlungen mit unterschiedlichen Vorbereitungen.'],
      ['Geben Sie Kunden nach der Behandlung verständliche Pflegehinweise mit?', 'Fassen Sie die wichtigsten Hinweise pro Behandlung auf einem kurzen Merkblatt zusammen.', 'Kunden können die Pflege zu Hause nachlesen.', 'Lassen Sie jemanden mit dem Merkblatt erklären, was am selben Abend zu beachten ist.'],
    ],
    [
      ['Können Ihre Kunden gleich einen passenden Auffüll- oder Folgetermin vormerken?', 'Bieten Sie beim Bezahlen einen Termin im empfohlenen Abstand an.', 'Kunden können ihren bevorzugten Zeitraum frühzeitig sichern.', 'Prüfen Sie nach einer Beispielbehandlung, ob ein passender Folgetermin leicht zu finden ist.'],
      ['Bieten Sie ausgebuchte Zeiten mit einer Warteliste an?', 'Prüfen Sie die Wartelistenfunktion Ihres vorhandenen Kalenders.', 'Interessenten können ihr Interesse an einer früheren Zeit hinterlegen.', 'Tragen Sie einen Testkontakt mit einem konkreten Zeitwunsch ein.'],
    ],
    [
      ['Sehen Sie im Kalender sofort, welche Behandlung und Extras gebucht wurden?', 'Ergänzen Sie die vorhandenen Termintypen um separat auswählbare Extras.', 'Das Team kann die Zeit und das Material passend einplanen.', 'Buchen Sie eine Testbehandlung mit Ablösen und prüfen Sie Bezeichnung und Dauer.'],
      ['Informiert Ihre Warteliste passende Kunden, wenn ein Termin frei wird?', 'Prüfen Sie bei einer Testabsage, welche Benachrichtigung Ihr Buchungssystem bereits anbietet.', 'Freie Termine können Kunden erreichen, die den passenden Zeitraum hinterlegt haben.', 'Geben Sie einen Testtermin frei und prüfen Sie die Meldung beim Testkontakt.'],
    ],
  ]),
  dienstleistungen: katalog([
    [
      ['Finden Interessenten auf Ihrer Website den passenden Weg für eine Anfrage?', 'Benennen Sie am häufigsten Einstieg klar, wie Interessenten Sie für ein Erstgespräch erreichen.', 'Ein eindeutiger Kontaktweg hilft Interessenten bei der ersten Anfrage.', 'Lassen Sie jemanden am Handy eine Kontaktmöglichkeit für ein konkretes Anliegen suchen.'],
      ['Ist bei jeder neuen Anfrage klar, wer bis wann antwortet?', 'Legen Sie eine zuständige Person und eine Rückmeldefrist für das gemeinsame Postfach fest.', 'Anfragen bleiben auch bei Abwesenheit einer Person im Blick.', 'Senden Sie eine Testanfrage und prüfen Sie, wer sie übernimmt.'],
    ],
    [
      ['Können Interessenten vor dem Erstkontakt erkennen, ob Ihre Leistung zu ihrem Anliegen passt?', 'Beschreiben Sie auf der Leistungsseite ein typisches Anliegen und das erwartbare Ergebnis.', 'Konkrete Beispiele helfen Interessenten bei der Vorauswahl.', 'Lassen Sie jemanden anhand eines Falls die passende Leistung auswählen.'],
      ['Wissen Interessenten nach dem Erstgespräch, wann sie Ihr Angebot erhalten?', 'Vereinbaren Sie zum Gesprächsende ein Datum und halten Sie es im Kalender fest.', 'Beide Seiten können mit demselben Termin planen.', 'Prüfen Sie beim nächsten Angebot Versanddatum und Gesprächszusage.'],
    ],
    [
      ['Wissen Kunden vor dem Start, welche Unterlagen Sie von ihnen brauchen?', 'Ergänzen Sie die Startmail um eine kurze Liste der benötigten Unterlagen.', 'Vollständige Unterlagen erleichtern den Einstieg ohne weitere Rückfragen.', 'Spielen Sie einen Projektstart anhand der Mail durch.'],
      ['Wissen Kunden bei einem laufenden Auftrag, wann Sie sich wieder melden?', 'Nennen Sie am Ende jeder Zwischenmeldung den Termin für das nächste Update.', 'Kunden können den Stand einordnen und wissen, wann sie wieder von Ihnen hören.', 'Vergleichen Sie zwei aufeinanderfolgende Meldungen mit der vereinbarten Frist.'],
    ],
    [
      ['Fragen Sie nach Abschluss, ob das Ergebnis im Alltag funktioniert?', 'Vereinbaren Sie bei der Übergabe einen kurzen Rückblickstermin.', 'Probleme fallen auf, sobald Kunden das Ergebnis selbst einsetzen.', 'Lassen Sie sich beim Rückblick einen typischen Anwendungsfall zeigen.'],
      ['Wissen Kunden, wie sie später eine Ergänzung beauftragen können?', 'Ergänzen Sie die Abschlussmail um den zuständigen Kontakt für Folgeaufträge.', 'Der nächste Auftrag kann an die bisherige Zusammenarbeit anknüpfen.', 'Suchen Sie in einer älteren Abschlussmail den Weg für eine Folgeanfrage.'],
    ],
    [
      ['Steht der aktuelle Stand jeder Anfrage in Ihrer gemeinsamen Übersicht?', 'Ergänzen Sie in Ihrer vorhandenen Übersicht eine Spalte für den nächsten Schritt und dessen Termin.', 'Auch bei einem Wechsel der Zuständigkeit bleibt sichtbar, was ansteht.', 'Wählen Sie eine offene Anfrage und prüfen Sie den nächsten fälligen Schritt.'],
      ['Finden Sie und Ihre Kunden die zuletzt freigegebene Datei schnell?', 'Benennen Sie im vorhandenen gemeinsamen Ordner den freigegebenen Stand mit Datum.', 'Eine eindeutige Kennzeichnung hilft beiden Seiten, dieselbe Version zu verwenden.', 'Lassen Sie zwei Beteiligte unabhängig voneinander die aktuelle Datei öffnen.'],
    ],
  ]),
  gastronomie: katalog([
    [
      ['Können Gäste einen Tisch reservieren, ohne mitten im Service anzurufen?', 'Nennen Sie auf Ihrer Website einen schriftlichen Reservierungsweg und die Zeiten, zu denen Sie gut ans Telefon gehen.', 'Gäste kommen auch dann zu Ihnen durch, wenn im Service niemand abheben kann.', 'Suchen Sie am Handy Ihren Reservierungsweg und senden Sie eine Testanfrage.'],
      ['Finden Gäste Ihre aktuellen Öffnungs- und Küchenzeiten am Handy?', 'Gleichen Sie Öffnungszeiten, Küchenschluss und Ruhetage auf Website, Aushang und Kartenprofil ab.', 'Gäste stehen seltener vor verschlossener Tür oder kalter Küche.', 'Suchen Sie Ihr Lokal am Handy und vergleichen Sie die Zeiten mit dem Aushang.'],
    ],
    [
      ['Können neue Gäste Ihre aktuelle Speisekarte mit Preisen online lesen?', 'Stellen Sie die gültige Karte auf Ihre Website und entfernen Sie ältere Fassungen.', 'Gäste entscheiden oft schon vor dem Besuch, ob Angebot und Preis passen.', 'Öffnen Sie die Karte am Handy und vergleichen Sie einige Gerichte mit der Karte am Tisch.'],
      ['Erfahren Interessenten schnell, ob Sie Gruppen und Feiern annehmen?', 'Ergänzen Sie auf der Website mögliche Gruppengrößen, Räume und den Kontakt für Feiern.', 'Klare Angaben ersparen beiden Seiten Anfragen, die nicht passen.', 'Lassen Sie jemanden von außen herausfinden, ob eine Geburtstagsfeier bei Ihnen möglich ist.'],
    ],
    [
      ['Bekommen Gäste zu jeder Reservierung eine klare Bestätigung mit Absageweg?', 'Ergänzen Sie Ihre Bestätigung um Tag, Uhrzeit, Personenzahl und einen einfachen Weg zum Absagen.', 'Wer leicht absagen kann, gibt den Tisch eher rechtzeitig frei.', 'Reservieren Sie testweise einen Tisch und sagen Sie ihn allein mit der Bestätigung wieder ab.'],
      ['Weiß Ihr Service vor dem Eintreffen von Wünschen wie Kinderstuhl oder Hund?', 'Fragen Sie bei jeder Reservierung nach Besonderheiten und notieren Sie sie direkt beim Eintrag.', 'Der passende Tisch lässt sich vorbereiten, bevor die Gäste in der Tür stehen.', 'Lesen Sie die Reservierungen für heute und prüfen Sie, ob Besonderheiten vermerkt sind.'],
    ],
    [
      ['Können Gäste beim Gehen gleich den nächsten Tisch reservieren?', 'Halten Sie beim Bezahlen den Kalender bereit und fragen Sie, ob schon ein nächster Besuch geplant ist.', 'Der Gast muss später nicht noch einmal anrufen.', 'Spielen Sie im Team das Bezahlen durch und tragen Sie dabei eine Testreservierung ein.'],
      ['Sehen Gäste im Lokal, welche Aktionen oder Saisongerichte als Nächstes kommen?', 'Legen Sie einen kurzen Hinweis mit Datum auf die Tische oder hängen Sie ihn am Ausgang auf.', 'Ein konkreter Anlass macht den nächsten Besuch leichter planbar.', 'Setzen Sie sich an einen Tisch und prüfen Sie, ob der nächste Termin von dort zu sehen ist.'],
    ],
    [
      ['Stehen alle Reservierungen in einem einzigen Kalender?', 'Legen Sie fest, welcher Kalender allein gilt, und tragen Sie dort jede Anfrage sofort ein.', 'Ein gemeinsamer Stand beugt doppelt vergebenen Tischen vor.', 'Vergleichen Sie Postfach, Nachrichten und Zettel von heute mit dem Kalender.'],
      ['Kann jeder im Team erkennen, wann ein wichtiger Artikel nachbestellt werden muss?', 'Schreiben Sie für einige wichtige Artikel eine Mindestmenge ans Regal.', 'Die Bestellung hängt dann nicht am Gefühl einer einzelnen Person.', 'Bitten Sie eine Aushilfe, am Regal zu zeigen, was heute bestellt werden muss.'],
    ],
  ]),
  praxen: katalog([
    [
      ['Wissen Patienten, zu welchen Zeiten sie telefonisch gut durchkommen?', 'Nennen Sie auf der Ansage und auf der Website die Zeiten, in denen das Telefon gut besetzt ist.', 'Planbare Anliegen verteilen sich besser, wenn die ruhigeren Zeiten bekannt sind.', 'Hören Sie Ihre Ansage ab und vergleichen Sie die Zeiten mit der Website.'],
      ['Hat Ihre Praxis eine feste Zeit und eine zuständige Person für Rückrufe?', 'Tragen Sie ein tägliches Rückruffenster mit Namen in den Dienstplan ein.', 'Rückrufe gehen nicht unter, während am Empfang Patienten stehen.', 'Prüfen Sie am Anrufbeantworter, ob die Nachrichten von gestern erledigt sind.'],
    ],
    [
      ['Erkennen neue Patienten auf Ihrer Website, ob Sie sie derzeit aufnehmen?', 'Ergänzen Sie auf der Startseite einen Satz zur Aufnahme und zum Weg für den ersten Termin.', 'Eine klare Auskunft erspart vergebliche Anrufe.', 'Lassen Sie jemanden am Handy herausfinden, wie ein erster Termin zustande kommt.'],
      ['Sehen neue Patienten, welche Untersuchungen oder Behandlungen Sie anbieten?', 'Beschreiben Sie Ihre häufigsten Leistungen in einfachen Worten ohne Heilversprechen.', 'Patienten können besser einschätzen, ob sie bei Ihnen richtig sind.', 'Lassen Sie eine fachfremde Person zwei Ihrer Leistungen mit eigenen Worten erklären.'],
    ],
    [
      ['Wissen neue Patienten vor dem ersten Termin, was sie mitbringen sollen?', 'Stellen Sie eine kurze Liste auf die Website, etwa mit Karte und Überweisung oder Verordnung.', 'Der Termin kann beginnen, ohne dass Unterlagen nachgereicht werden müssen.', 'Fragen Sie am Empfang, was zuletzt gefehlt hat, und vergleichen Sie es mit der Liste.'],
      ['Sagen Sie Patienten im Wartezimmer Bescheid, wenn es länger dauert?', 'Legen Sie fest, wer am Empfang Verzögerungen anspricht und ab wann.', 'Patienten können die Wartezeit einordnen und bei Bedarf umplanen.', 'Fragen Sie am Empfang, wer bei der letzten Verzögerung Bescheid gegeben hat.'],
    ],
    [
      ['Bekommen Patienten einen nötigen Folgetermin, bevor sie die Praxis verlassen?', 'Vereinbaren Sie nötige Folgetermine direkt nach der Behandlung am Empfang.', 'Ein weiterer Anruf nur für den Termin entfällt.', 'Prüfen Sie bei einigen Patienten von heute, ob ein nötiger Folgetermin eingetragen ist.'],
      ['Wissen Ihre Patienten, wie sie ein Folgerezept oder eine Verordnung anfragen?', 'Beschreiben Sie auf einem Aushang und auf der Website den Weg und die übliche Bearbeitungszeit.', 'Patienten in laufender Behandlung finden den richtigen Weg ohne Nachfrage.', 'Lassen Sie jemanden den Weg allein mit Aushang oder Website erklären.'],
    ],
    [
      ['Erreichen Angaben neuer Patienten Ihr Praxissystem, ohne abgetippt zu werden?', 'Prüfen Sie, ob Ihr Praxissystem ein geschütztes Formular oder die Eingabe am Gerät bereits anbietet.', 'Eine direkte Übernahme spart Tipparbeit und beugt Übertragungsfehlern vor.', 'Legen Sie einen erfundenen Testpatienten an und zählen Sie, was von Hand übertragen wird.'],
      ['Holen Sie die Einwilligung ein, bevor Sie Terminerinnerungen verschicken?', 'Ergänzen Sie im Aufnahmebogen ein eigenes, freiwilliges Feld für Terminerinnerungen.', 'Eine dokumentierte Einwilligung zeigt dem Team, wen es erinnern darf.', 'Wählen Sie eine verschickte Erinnerung aus und suchen Sie die passende Einwilligung.'],
    ],
  ]),
  kanzleien: katalog([
    [
      ['Erfahren Mandanten bei einem Anruf, wann sie einen Rückruf bekommen?', 'Vereinbaren Sie bei jeder Anrufnotiz ein Zeitfenster und eine zuständige Person.', 'Mandanten können sich den Rückruf einrichten und sind dann eher erreichbar.', 'Nehmen Sie die letzte Anrufnotiz und prüfen Sie, ob Zeitfenster und Name darauf stehen.'],
      ['Wissen Mandanten, wen sie in der Kanzlei bei dringenden Fristen erreichen?', 'Nennen Sie in Ihrer Abwesenheitsnotiz und auf der Ansage die Vertretung für fristgebundene Anliegen.', 'Eilige Schreiben gelangen auch bei Abwesenheit an eine zuständige Person.', 'Lösen Sie die Abwesenheitsnotiz mit einer Testmail aus und prüfen Sie die Angaben.'],
    ],
    [
      ['Erkennen Ratsuchende vor dem Anruf, ob Sie ihr Anliegen bearbeiten?', 'Beschreiben Sie Ihre Schwerpunkte mit typischen Anlässen, etwa Kündigung, Erbfall oder Gründung.', 'Ratsuchende kennen oft ihr Problem, aber nicht den Namen des Fachgebiets.', 'Lassen Sie eine fachfremde Person für einen Beispielfall das passende Gebiet finden.'],
      ['Wissen Anfragende vor dem Erstgespräch, ob und welche Kosten entstehen?', 'Ergänzen Sie Ihre Terminbestätigung um einen Satz zur Vergütung des Erstgesprächs.', 'Offene Kostenfragen halten manche davon ab, einen Termin anzunehmen.', 'Lesen Sie die letzte Terminbestätigung und suchen Sie die Angabe zu den Kosten.'],
    ],
    [
      ['Verstehen Mandanten Ihre Unterlagenliste ohne Rückfrage?', 'Ergänzen Sie bei häufig fehlenden Unterlagen, woran man sie erkennt und wer sie verschickt.', 'Wer weiß, wonach er sucht, kann vollständiger liefern.', 'Lassen Sie eine fachfremde Person zu drei Punkten der Liste sagen, was gemeint ist.'],
      ['Informieren Sie Mandanten unaufgefordert über den Stand ihrer Sache?', 'Tragen Sie in jede laufende Akte ein Datum für die nächste kurze Zwischenmeldung ein.', 'Eine Meldung ohne Neuigkeiten beantwortet ebenfalls die Frage nach dem Stand.', 'Wählen Sie eine laufende Akte und prüfen Sie Datum und Inhalt der letzten Meldung.'],
    ],
    [
      ['Sagen Sie Mandanten zum Abschluss, worauf sie künftig achten sollten?', 'Ergänzen Sie Ihr Abschlussschreiben um die nächsten Schritte und Termine, die der Mandant selbst im Blick hat.', 'Mandanten wissen, was nach dem Ende der Bearbeitung noch auf sie zukommt.', 'Lesen Sie ein Abschlussschreiben und suchen Sie darin den nächsten Schritt.'],
      ['Besprechen Sie mit Dauermandanten regelmäßig, was sich bei ihnen verändert hat?', 'Vereinbaren Sie beim nächsten Gespräch einen festen Termin für den gemeinsamen Rückblick.', 'Veränderungen kommen zur Sprache, bevor sie zu einem eiligen Fall werden.', 'Prüfen Sie bei einem Dauermandat, wann das letzte Gespräch ohne akuten Anlass stattfand.'],
    ],
    [
      ['Können Mandanten vertrauliche Unterlagen auf einem geschützten Weg übermitteln?', 'Prüfen Sie den geschützten Austausch Ihrer Kanzleisoftware und nennen Sie ihn in der Unterlagenliste.', 'Vertrauliche Daten gehören nicht in eine unverschlüsselte Mail.', 'Übermitteln Sie eine Testdatei ohne echte Daten und prüfen Sie, wo sie ankommt.'],
      ['Sehen Sie je Mandat auf einen Blick, welche Unterlagen noch fehlen?', 'Führen Sie in der vorhandenen Akte eine Liste mit Eingangsdatum und offenem Punkt.', 'Das Team kann gezielt nachfragen, ohne alle Eingänge neu durchzusehen.', 'Lassen Sie eine Kollegin oder einen Kollegen bei einem fremden Mandat die fehlenden Unterlagen nennen.'],
    ],
  ]),
  'kfz-werkstatt': katalog([
    [
      ['Können Kunden ihr Auto auch außerhalb Ihrer Öffnungszeiten abgeben?', 'Beschreiben Sie auf der Website, ob und wie eine Schlüsselabgabe vor oder nach Betriebsschluss möglich ist.', 'Berufstätige können die Abgabe besser in ihren Tag einplanen.', 'Gehen Sie den beschriebenen Weg vom Parkplatz bis zur Schlüsselabgabe selbst ab.'],
      ['Geht bei Ihnen jemand ans Telefon, während in der Halle gearbeitet wird?', 'Teilen Sie den Telefondienst je Halbtag einer Person zu und hängen Sie den Plan auf.', 'Anrufe hängen dann nicht davon ab, wer gerade die Hände frei hat.', 'Rufen Sie während der Arbeitszeit von außen an und prüfen Sie, wer abhebt.'],
    ],
    [
      ['Erkennen neue Kunden, welche Marken und Arbeiten Sie übernehmen?', 'Ergänzen Sie auf der Website Ihre häufigsten Arbeiten und die Fahrzeuge, die Sie nicht annehmen.', 'Autofahrer sehen vor dem Anruf, ob ihr Fahrzeug bei Ihnen richtig ist.', 'Lassen Sie jemanden herausfinden, ob Sie an einem bestimmten Modell die Bremsen erneuern.'],
      ['Erfahren Anfragende vor dem Termin, mit welchem Kostenrahmen sie rechnen müssen?', 'Lassen Sie sich bei planbaren Arbeiten die Fahrzeugscheindaten geben und nennen Sie einen Rahmen.', 'Kunden können den Auftrag besser einordnen, bevor sie das Auto bringen.', 'Spielen Sie eine Anfrage zum Bremsenwechsel durch und prüfen Sie, welche Angaben dafür fehlen.'],
    ],
    [
      ['Klären Sie bei der Annahme, bis zu welchem Betrag Sie ohne Rückfrage arbeiten?', 'Ergänzen Sie den Auftragszettel um Kostengrenze, Rückrufnummer und Erreichbarkeit am selben Tag.', 'Bei kleinen Zusatzarbeiten muss das Auto nicht auf eine Antwort warten.', 'Nehmen Sie die Aufträge von heute und prüfen Sie, ob die drei Angaben ausgefüllt sind.'],
      ['Verstehen Kunden, warum eine zusätzliche Reparatur nötig ist?', 'Zeigen Sie das Bauteil bei der Freigabe auf einem Foto und erklären Sie die Folge in einem Satz.', 'Kunden können leichter entscheiden, wenn sie den Schaden selbst sehen.', 'Zeigen Sie einer fachfremden Person ein Schadensfoto mit Text und fragen Sie, was kaputt ist.'],
    ],
    [
      ['Sagen Sie Kunden bei der Abholung, welche Arbeiten als Nächstes anstehen?', 'Notieren Sie auf der Rechnung, was bei der Durchsicht auffiel und wann es geprüft werden sollte.', 'Kunden können die nächste Arbeit einplanen, bevor sie dringend wird.', 'Lesen Sie die letzte Rechnung und suchen Sie den Hinweis auf die nächste Arbeit.'],
      ['Fragen Sie Kunden, ob sie an Inspektion oder Hauptuntersuchung erinnert werden wollen?', 'Ergänzen Sie den Annahmebogen um eine freiwillige Einwilligung mit gewünschtem Kontaktweg.', 'Erinnerungen gehen dann nur an Kunden, die sie ausdrücklich möchten.', 'Prüfen Sie bei einem Stammkunden, ob Einwilligung und Kontaktweg vermerkt sind.'],
    ],
    [
      ['Sehen Sie für jedes Auto auf dem Hof, worauf es gerade wartet?', 'Ergänzen Sie Ihre vorhandene Auftragsübersicht um den Grund: Freigabe, Teil, Kollege oder Abholung.', 'Das Team erkennt, welcher nächste Schritt eine Bühne wieder frei macht.', 'Wählen Sie ein stehendes Auto und suchen Sie den Wartegrund in der Übersicht.'],
      ['Lässt sich jedes gelieferte Ersatzteil sofort einem Auftrag zuordnen?', 'Beschriften Sie Teile beim Eingang mit der Auftragsnummer und tragen Sie den Eingang im Auftrag ein.', 'Vor dem Einbau muss niemand nach dem richtigen Karton suchen.', 'Greifen Sie ein Teil aus dem Regal und suchen Sie den zugehörigen Auftrag.'],
    ],
  ]),
  einzelhandel: katalog([
    [
      ['Können Kunden vor dem Weg in den Laden erfragen, ob ein Artikel da ist?', 'Nennen Sie auf Website und Ladenprofil einen Kontaktweg für Fragen zur Verfügbarkeit.', 'Kunden machen sich seltener umsonst auf den Weg.', 'Fragen Sie über diesen Weg nach einem Artikel und prüfen Sie, wer die Anfrage beantwortet.'],
      ['Stimmen Ihre Öffnungszeiten online auch an Feiertagen und in den Ferien?', 'Tragen Sie die nächsten abweichenden Öffnungstage auf der Website und im Ladenprofil ein.', 'Kunden verlassen sich auf die Zeiten, die sie unterwegs finden.', 'Suchen Sie Ihren Laden am Handy und prüfen Sie den nächsten Feiertag.'],
    ],
    [
      ['Erkennen Passanten und Suchende, was es bei Ihnen Besonderes gibt?', 'Nennen Sie im Schaufenster und auf der Startseite die Warengruppen, für die Kunden gezielt kommen.', 'Neue Kunden sehen schneller, ob sich der Besuch für sie lohnt.', 'Fragen Sie jemanden vor dem Schaufenster, was es im Laden zu kaufen gibt.'],
      ['Finden Interessenten online heraus, welche Marken oder Warengruppen Sie führen?', 'Ergänzen Sie auf Ihrer Website eine kurze, gepflegte Sortimentsübersicht.', 'Wer etwas Bestimmtes sucht, kann Ihren Laden in die Auswahl nehmen.', 'Suchen Sie online nach einer Ihrer Marken und Ihrem Ort.'],
    ],
    [
      ['Erfahren Kunden zuverlässig, wenn ihre bestellte Ware eingetroffen ist?', 'Prüfen Sie bei jeder Lieferung zuerst die Kundenbestellungen und geben Sie am selben Tag Bescheid.', 'Kunden müssen nicht selbst nach ihrer Bestellung fragen.', 'Nehmen Sie ein Stück aus dem Abholfach und prüfen Sie, ob der Kunde benachrichtigt wurde.'],
      ['Bieten Sie Kunden einen klaren nächsten Schritt an, wenn ein Artikel fehlt?', 'Vereinbaren Sie im Team, dass jede Absage mit einer Alternative oder Bestellung verbunden wird.', 'Der Besuch endet nicht mit einem bloßen Nein.', 'Fragen Sie im Team reihum, was bei einem ausverkauften Artikel angeboten wird.'],
    ],
    [
      ['Wissen Ihre Kunden beim Kauf, wie Umtausch und Reklamation bei Ihnen ablaufen?', 'Hängen Sie Ihre Umtauschregel gut lesbar an die Kasse und trennen Sie sie vom Recht bei Mängeln.', 'Klare Regeln vermeiden Ärger, wenn ein Kunde mit der Ware zurückkommt.', 'Lassen Sie zwei Teammitglieder denselben Umtauschfall erklären und vergleichen Sie die Antworten.'],
      ['Erfahren Stammkunden im Laden, wann neue Ware oder Aktionen kommen?', 'Schreiben Sie den nächsten Termin auf eine Tafel an der Kasse.', 'Kunden haben einen konkreten Anlass für den nächsten Besuch.', 'Stellen Sie sich an die Kasse und prüfen Sie, ob der Hinweis aktuell und lesbar ist.'],
    ],
    [
      ['Merken Sie bei wichtigen Artikeln rechtzeitig, dass der Bestand knapp wird?', 'Legen Sie für einige wichtige Artikel eine Mindestmenge fest und markieren Sie sie im Regal oder in der Kasse.', 'Die Nachbestellung beginnt, bevor eine Lücke entsteht.', 'Zählen Sie einen wichtigen Artikel und vergleichen Sie ihn mit seiner Mindestmenge.'],
      ['Stehen alle Kundenbestellungen mit Name, Artikel und Termin in einer Liste?', 'Übertragen Sie lose Zettel in eine gemeinsame Liste, auf Papier oder in der vorhandenen Kasse.', 'Jeder im Team kann Auskunft geben, auch wenn die Annahme jemand anderes gemacht hat.', 'Suchen Sie einen Bestellzettel im Laden und prüfen Sie, ob der Eintrag in der Liste steht.'],
    ],
  ]),
  hausverwaltung: katalog([
    [
      ['Wissen Mieter, wen sie bei einem Notfall am Wochenende erreichen?', 'Prüfen Sie den Aushang im Treppenhaus und ergänzen Sie Notfallnummer und typische Notfälle.', 'Bei einem Wasserschaden zählt, dass niemand erst nach einer Nummer suchen muss.', 'Rufen Sie die Nummer vom Aushang an und prüfen Sie, wer sich meldet.'],
      ['Haben Eigentümer eine feste Ansprechperson mit Vertretung?', 'Ergänzen Sie in Ihrer Mailsignatur je Objekt die zuständige Person und ihre Vertretung.', 'Anliegen landen auch in der Urlaubszeit bei jemandem, der das Objekt kennt.', 'Wählen Sie ein Objekt und fragen Sie im Büro, wer heute die Vertretung hat.'],
    ],
    [
      ['Beantworten Ihre Wohnungsanzeigen die häufigsten Fragen schon vorab?', 'Ergänzen Sie Gesamtmiete, Einzugstermin, Stockwerk, Aufzug und Regeln zur Tierhaltung.', 'Interessenten können selbst prüfen, ob die Wohnung für sie infrage kommt.', 'Vergleichen Sie die letzten Anfragen mit dem Text der Anzeige.'],
      ['Erkennen Eigentümer auf Ihrer Website, welche Objekte und Aufgaben Sie übernehmen?', 'Beschreiben Sie Verwaltungsarten, Einsatzgebiet und den Weg zu einem ersten Gespräch.', 'Eigentümer sehen früh, ob Ihr Angebot zu ihrem Haus passt.', 'Lassen Sie jemanden herausfinden, ob Sie ein kleines Mietshaus in Ihrem Ort verwalten.'],
    ],
    [
      ['Erfahren Mieter nach einer Schadensmeldung ohne Nachfrage, wie es weitergeht?', 'Bestätigen Sie jede Meldung mit Vorgangsnummer und melden Sie sich bei Auftrag und Termin erneut.', 'Anrufe zum Stand werden seltener nötig, wenn die Auskunft schon da ist.', 'Wählen Sie eine offene Meldung und prüfen Sie, was der Mieter zuletzt erfahren hat.'],
      ['Wissen Mietinteressenten, welche Angaben Sie wann von ihnen brauchen?', 'Fragen Sie vor der Besichtigung nur Kontaktdaten ab und erklären Sie, dass Nachweise erst später folgen.', 'Interessenten können sich vorbereiten, ohne zu früh Persönliches preiszugeben.', 'Lesen Sie Ihre erste Antwort an Interessenten und streichen Sie Fragen nach dem Einkommen.'],
    ],
    [
      ['Fragen Sie Mieter nach einer Reparatur, ob der Schaden wirklich behoben ist?', 'Schließen Sie einen Vorgang erst nach einer kurzen Rückfrage beim Mieter.', 'Ein ungelöster Schaden fällt auf, bevor daraus eine Beschwerde wird.', 'Prüfen Sie beim zuletzt geschlossenen Vorgang, ob eine Rückmeldung vermerkt ist.'],
      ['Informieren Sie Eigentümer von sich aus über größere Vorgänge an ihrem Objekt?', 'Vereinbaren Sie mit jedem Eigentümer, ab welcher Kostengrenze und auf welchem Weg Sie Bescheid geben.', 'Eigentümer können Rechnungen einordnen, wenn sie den Anlass schon kennen.', 'Nehmen Sie eine größere Rechnung und suchen Sie die Nachricht an den Eigentümer dazu.'],
    ],
    [
      ['Laufen Meldung, Auftrag und Rechnung eines Schadens unter einer Nummer zusammen?', 'Vergeben Sie je Meldung eine Nummer und bitten Sie Handwerker, sie auf der Rechnung anzugeben.', 'Die Rechnungsprüfung gelingt ohne Suche in mehreren Ablagen.', 'Nehmen Sie eine Handwerkerrechnung und suchen Sie die ursprüngliche Meldung.'],
      ['Erfasst Ihr Team bei jeder Schadensmeldung dieselben Pflichtangaben?', 'Legen Sie eine Vorlage an: Wohnung, Bauteil, Schaden, Beginn, Rückrufnummer und Zeiten für den Zutritt.', 'Der Handwerker kann ohne weitere Rückfragen beauftragt werden.', 'Prüfen Sie die letzte Meldung darauf, ob ein Handwerker damit direkt losfahren könnte.'],
    ],
  ]),
  'fitness-kurse': katalog([
    [
      ['Sehen Teilnehmende ohne Nachfrage, ob in einem Kurs noch Plätze frei sind?', 'Zeigen Sie freie Plätze in Ihrer vorhandenen Buchung an oder aktualisieren Sie den Kursplan täglich.', 'Die Frage nach freien Plätzen muss niemand mehr nach dem Unterricht beantworten.', 'Suchen Sie am Handy den nächsten Kurs und prüfen Sie, ob freie Plätze erkennbar sind.'],
      ['Erreichen Mitglieder Sie auch, während gerade ein Kurs läuft?', 'Nennen Sie am Eingang und auf der Ansage einen schriftlichen Kontaktweg und die übliche Antwortzeit.', 'Anliegen gehen nicht verloren, wenn der Tresen gerade leer ist.', 'Rufen Sie während eines Kurses an und folgen Sie dem genannten Weg.'],
    ],
    [
      ['Erkennen Neulinge, welcher Kurs zu ihrem Stand passt?', 'Ergänzen Sie im Kursplan je Kurs einen Satz zu Anspruch und nötiger Vorerfahrung.', 'Neulinge trauen sich eher, wenn sie wissen, was sie erwartet.', 'Lassen Sie jemanden ohne Vorerfahrung einen passenden Kurs auswählen.'],
      ['Finden Interessenten heraus, wie eine Probestunde bei Ihnen abläuft?', 'Beschreiben Sie auf der Website Anmeldung, Dauer, Kosten und mögliche nächste Schritte.', 'Ein klarer Ablauf macht den ersten Besuch leichter.', 'Lassen Sie jemanden am Handy eine Probestunde bis zur Anmeldung durchspielen.'],
    ],
    [
      ['Wissen neue Teilnehmende, was sie zum ersten Kurs mitbringen sollen?', 'Ergänzen Sie die Anmeldebestätigung um Kleidung, Ausrüstung, Ankunftszeit und Umkleide.', 'Die erste Stunde beginnt ruhiger, wenn solche Fragen vorher geklärt sind.', 'Lesen Sie die Bestätigung und packen Sie danach in Gedanken Ihre Tasche.'],
      ['Kennen Ihre Teilnehmenden die Absagefrist und den Weg zum Absagen?', 'Schreiben Sie Frist und Absageweg in den Kursplan und in die Bestätigung.', 'Rechtzeitig abgesagte Plätze können an andere weitergehen.', 'Fragen Sie vor dem nächsten Kurs zwei Teilnehmende, bis wann sie absagen können.'],
    ],
    [
      ['Vereinbaren Sie die Einweisung direkt beim Abschluss der Mitgliedschaft?', 'Tragen Sie den Termin ein, solange das neue Mitglied noch vor Ihnen steht.', 'Neue Mitglieder finden schneller in ihr Training.', 'Prüfen Sie bei den letzten neuen Mitgliedern, ob ein Einweisungstermin eingetragen ist.'],
      ['Fragen Sie neue Mitglieder nach den ersten Wochen, wie es ihnen geht?', 'Setzen Sie beim Vertragsabschluss einen Kalendereintrag für ein kurzes Gespräch im Studio.', 'Schwierigkeiten kommen zur Sprache, bevor jemand wegbleibt.', 'Suchen Sie im Kalender das nächste Gespräch und prüfen Sie, wer es führt.'],
    ],
    [
      ['Rückt bei einer Absage nach fester Regel jemand von der Warteliste nach?', 'Legen Sie die Reihenfolge fest und prüfen Sie die Wartelistenfunktion Ihrer vorhandenen Buchung.', 'Freie Plätze bleiben seltener leer, wenn niemand erst entscheiden muss.', 'Sagen Sie eine Testbuchung ab und prüfen Sie, was bei der nächsten Person ankommt.'],
      ['Sehen Sie sofort, wie viele Einheiten auf einer Zehnerkarte noch frei sind?', 'Führen Sie die Restguthaben an einer Stelle, etwa in der vorhandenen Buchung oder einer Liste.', 'Team und Teilnehmende gehen vom selben Stand aus.', 'Wählen Sie eine Karte und vergleichen Sie die Stempel mit dem erfassten Guthaben.'],
    ],
  ]),
  andere: katalog([
    [
      ['Finden Ihre Kunden am Handy schnell heraus, wie sie Sie erreichen?', 'Machen Sie Ihren wichtigsten Kontaktweg auf der Startseite sichtbar.', 'Kunden kommen direkt zur richtigen Kontaktmöglichkeit.', 'Öffnen Sie Ihre Startseite am Handy und folgen Sie dem Kontaktweg.'],
      ['Sagen Sie bei neuen Anfragen, bis wann Sie zurückschreiben oder zurückrufen?', 'Ergänzen Sie in Ihrer vorhandenen Eingangsbestätigung eine realistische Frist.', 'Kunden können ihre nächsten Schritte planen, solange sie auf eine Antwort warten.', 'Senden Sie eine Testanfrage und prüfen Sie die genannte Frist.'],
    ],
    [
      ['Erkennen Interessenten schnell, welches Angebot zu ihrem Anliegen passt?', 'Ergänzen Sie bei Ihren wichtigsten Angeboten jeweils ein typisches Beispiel.', 'Anschauliche Beispiele erleichtern die Auswahl.', 'Lassen Sie jemanden für ein konkretes Anliegen das passende Angebot auswählen.'],
      ['Halten Sie fest, wann Sie bei einem offenen Angebot nachfragen?', 'Setzen Sie beim Versand einen Termin in Ihrem vorhandenen Kalender.', 'Offene Angebote bleiben auch an arbeitsreichen Tagen im Blick.', 'Prüfen Sie, welches Angebot als Nächstes zur Nachfrage ansteht.'],
    ],
    [
      ['Wissen Ihre Kunden nach einer Zusage, was als Nächstes geschieht?', 'Ergänzen Sie die Bestätigung um den nächsten Schritt und einen Termin.', 'Kunden können sich auf den weiteren Ablauf einstellen.', 'Lesen Sie eine Musterbestätigung und prüfen Sie, ob Zeitpunkt und Aufgabe klar sind.'],
      ['Informieren Sie Kunden, sobald sich ein vereinbarter Termin ändert?', 'Legen Sie fest, wer betroffene Kunden bei Änderungen kontaktiert.', 'Eine frühe Nachricht hilft Kunden beim Umplanen.', 'Spielen Sie eine Terminverschiebung im Team bis zur Nachricht durch.'],
    ],
    [
      ['Können Ihre Kunden nach Abschluss einfach erneut bei Ihnen bestellen oder buchen?', 'Nennen Sie in Ihrer Abschlussnachricht den direkten Weg zur nächsten Bestellung oder Buchung.', 'Ein klarer Weg erleichtert das Wiederkommen.', 'Versuchen Sie einen Folgetermin allein mit der Abschlussnachricht anzustoßen.'],
      ['Fragen Sie Ihre Kunden, ob nach dem Kauf oder Termin noch etwas offen ist?', 'Bieten Sie bei der Übergabe eine kurze Rückfrage zum passenden Zeitpunkt an.', 'Offene Punkte lassen sich klären, während der Vorgang noch präsent ist.', 'Prüfen Sie bei einer Rückfrage, ob offene Punkte erfasst und bearbeitet wurden.'],
    ],
    [
      ['Finden Sie alle offenen Kundenanliegen in Ihrer vorhandenen Übersicht?', 'Ergänzen Sie je offenem Anliegen den nächsten Schritt und seine Fälligkeit.', 'Das Team sieht, was wann zu erledigen ist.', 'Gehen Sie eine Stichprobe aus dem Postfach durch und vergleichen Sie sie mit der Übersicht.'],
      ['Können Sie häufige Kundenfragen mit geprüften Textvorlagen beantworten?', 'Speichern Sie für eine wiederkehrende Frage eine Vorlage im vorhandenen Postfach.', 'Eine aktuelle Vorlage spart Tipparbeit und gibt einheitlich Auskunft.', 'Verwenden Sie die Vorlage in einer Testantwort und prüfen Sie die Angaben.'],
    ],
  ]),
} satisfies Record<CheckBranche, Frage[]>;
