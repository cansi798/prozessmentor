/** Vier Leistungen. [Branche, Nummer des Ablaufs] verweist auf passende Beispielabläufe. */
export const leistungen = [
  {
    id: 'prozessoptimierung', name: 'Prozessoptimierung', farbe: 'rosa', titel: 'Weglassen, was bremst.',
    kurz: 'Wir gehen den Weg eines Auftrags ab und streichen jeden Halt, der nichts bringt.',
    wann: ['Aufträge bleiben liegen, obwohl alle viel zu tun haben.', 'Dieselbe Angabe wird zwei- oder dreimal geschrieben.', 'Wenn eine Person fehlt, weiß niemand weiter.'],
    tun: [['Ablauf aufzeichnen', 'Ich begleite einen echten Auftrag, vom ersten Kontakt bis zur Rechnung. Jeder Schritt bekommt ein Zeichen.'], ['Halte finden', 'Warten und Liegen werden sichtbar. Meist fallen zwei oder drei Stellen sofort auf.'], ['Neu ordnen', 'Wir streichen, legen zusammen und klären, wer zuständig ist. Getestet wird an einem Auftrag.']],
    danach: 'Sie haben eine Seite, auf der Ihr Ablauf steht. So kurz, dass ihn auch die Aushilfe versteht.',
    beispiele: [['handwerk', 0], ['kfz-werkstatt', 0], ['hausverwaltung', 0]],
    fragen: [['Muss mein Team dafür den Betrieb unterbrechen?', 'Nein. Ich sehe beim normalen Arbeiten zu und stelle Fragen. Änderungen testen wir zuerst an einem einzelnen Auftrag.'], ['Was ist, wenn der Ablauf schon gut ist?', 'Dann sage ich Ihnen das. Auch das ist ein Ergebnis, mit dem Sie entscheiden können.']],
  },
  {
    id: 'digitalisierung', name: 'Digitalisierung', farbe: 'mint', titel: 'Vom Zettel ins System. Einmal.',
    kurz: 'Angaben werden dort erfasst, wo sie entstehen, und müssen nie wieder abgetippt werden.',
    wann: ['Zettel, Ordner und Fotos liegen an verschiedenen Orten.', 'Sie suchen Unterlagen, während der Kunde wartet.', 'Es gibt ein Programm, aber kaum jemand nutzt es.'],
    tun: [['Zuerst aufräumen', 'Ein unklarer Ablauf wird durch Software nur schneller unklar. Deshalb kommt die Ordnung vor dem Programm.'], ['Vorhandenes nutzen', 'Oft kann Ihr Kalender, Ihre Kasse oder Ihr Büroprogramm längst, was Ihnen fehlt.'], ['Gemeinsam einführen', 'Eine Funktion, ein Team, eine Woche. Erst wenn das sitzt, kommt die nächste.']],
    danach: 'Eine Angabe steht an einem Ort. Alle, die sie brauchen, sehen sie dort.',
    beispiele: [['handwerk', 1], ['praxen', 1], ['kanzleien', 0]],
    fragen: [['Geht das auch, wenn mein Team nicht technikaffin ist?', 'Ja. Wir beginnen mit einer einzigen Funktion, die sofort Arbeit abnimmt, und üben sie an echten Aufträgen.'], ['Was passiert mit alten Akten?', 'Das klären wir vorab. Häufig reicht es, ab einem Stichtag digital zu arbeiten und Altes nur bei Bedarf zu übernehmen. Aufbewahrungsfristen bleiben dabei im Blick.']],
  },
  {
    id: 'automatisierung', name: 'Automatisierung', farbe: 'blau', titel: 'Einmal auslösen. Der Rest läuft.',
    kurz: 'Erinnerungen, Bestätigungen und Übergaben passieren, ohne dass jemand daran denken muss.',
    wann: ['Sie schreiben täglich die gleichen Nachrichten.', 'Daten wandern von Hand von einem Programm ins nächste.', 'Etwas geht unter, weil gerade viel los ist.'],
    tun: [['Wiederholungen sammeln', 'Eine Woche lang notieren wir, was sich gleicht. Daraus wird eine kurze Liste.'], ['Auslöser festlegen', 'Zum Beispiel: Auftrag ist fertig. Dann geht die Nachricht raus und die Rechnung liegt bereit.'], ['Mit Sicherung bauen', 'Was schiefgehen darf, läuft allein. Was wichtig ist, bestätigt weiterhin ein Mensch.']],
    danach: 'Routine läuft im Hintergrund. Sie sehen, was erledigt ist, und greifen nur bei Ausnahmen ein.',
    beispiele: [['onlineshops', 0], ['friseur-beauty', 0], ['fitness-kurse', 0]],
    fragen: [['Brauche ich dafür künstliche Intelligenz?', 'Meistens nicht. Viele Automatisierungen sind einfache Wenn-dann-Regeln. KI lohnt sich dort, wo Texte gelesen oder sortiert werden, und nur mit Blick auf den Datenschutz.'], ['Was passiert, wenn etwas ausfällt?', 'Wir legen vorher fest, wer eine Meldung bekommt und wie es von Hand weitergeht.']],
  },
  {
    id: 'software-auswahl', name: 'Software-Auswahl', farbe: 'weiss', titel: 'Das Werkzeug passt zum Betrieb.',
    kurz: 'Ich helfe bei Auswahl, Test und Einkauf. Mit Ihrem Ablauf als Maßstab.',
    wann: ['Ihr Programm bremst mehr, als es hilft.', 'Sie haben drei Angebote und keinen Vergleich.', 'Sie zahlen für Funktionen, die niemand öffnet.'],
    tun: [['Bedarf aufschreiben', 'Aus Ihrem Ablauf entsteht eine kurze Liste: Muss, wäre gut, brauchen wir nicht.'], ['Mit echten Fällen testen', 'Zwei oder drei Kandidaten bekommen denselben Auftrag. Ihr Team probiert selbst.'], ['Sauber einkaufen', 'Laufzeit, Kosten, Datenschutz und Ausstieg werden geklärt, bevor Sie unterschreiben.']],
    danach: 'Sie entscheiden mit gutem Grund und wissen, wie Sie wieder herauskommen.',
    beispiele: [['gastronomie', 1], ['einzelhandel', 0], ['dienstleistungen', 1]],
    fragen: [['Empfehlen Sie bestimmte Anbieter?', 'Erst wenn Ihr Ablauf klar ist. Vorher kann niemand seriös sagen, was passt.'], ['Kann ich meine bisherigen Daten mitnehmen?', 'Das prüfen wir vor dem Kauf mit einem Testexport. Was sich nicht übernehmen lässt, wissen Sie dann rechtzeitig.']],
  },
] as const;
export type Leistung = (typeof leistungen)[number];
