import type { BranchenId } from '../data/branchen';

export type CheckBranche = BranchenId | 'andere';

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
      ['Versendet Ihr Kalender Terminerinnerungen automatisch?', 'Prüfen Sie die vorhandene Erinnerungsfunktion mit einem Testtermin.', 'Zuverlässige Erinnerungen erleichtern es Kunden, ihren Termin wahrzunehmen.', 'Prüfen Sie Zustellung und Uhrzeit der Erinnerung beim Testtermin.'],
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
