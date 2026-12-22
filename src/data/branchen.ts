/** Je Branche: ein Satz vorher, ein Satz nachher. Die Bilder in Bild.astro erzählen den Rest. */
export const branchen = [
  { id: 'handwerk', name: 'Handwerk', kurz: 'Angebot raus. Dann Stille.', titel: 'Ihr Angebot ist gut.', betont: 'Fassen Sie nach.', vorher: 'Niemand denkt mehr an das offene Angebot.', schritt: 'Wiedervorlage im vorhandenen System einrichten', nachher: 'Ihr System erinnert Sie. Ein Anruf klärt die Frage.' },
  { id: 'onlineshops', name: 'Onlineshops', kurz: '„Wo ist mein Paket?“', titel: 'Die Antwort ist da,', betont: 'bevor jemand fragt.', vorher: 'Käufer fragen nach. Sie suchen und antworten von Hand.', schritt: 'Versandstatus in der Bestätigung verlinken', nachher: 'Ein Klick zeigt, wo das Paket ist.' },
  { id: 'friseur-beauty', name: 'Friseur & Beauty', kurz: 'Sie will buchen. Es ist zu.', titel: 'Der nächste Termin,', betont: 'auch nach Feierabend.', vorher: 'Abends gibt es nur eine Telefonnummer.', schritt: 'Buchungslink nach dem Besuch anbieten', nachher: 'Die Kundin bucht vom Sofa aus.' },
  { id: 'kosmetik-nagelstudios', name: 'Kosmetik & Nagelstudios', kurz: 'Absage. Lücke im Kalender.', titel: 'Abgesagt heißt', betont: 'nicht leer.', vorher: 'Eine Kundin sagt ab. Der Platz bleibt frei.', schritt: 'Vorhandene Wartelistenfunktion prüfen', nachher: 'Wer auf der Warteliste steht, kann übernehmen.' },
  { id: 'dienstleistungen', name: 'Dienstleistungen', kurz: 'Anfrage da. Wer antwortet?', titel: 'Wer anfragt, weiß,', betont: 'wann Antwort kommt.', vorher: 'Jeder denkt, jemand anderes kümmert sich.', schritt: 'Zuständigkeit und Frist festlegen', nachher: 'Eine Person antwortet, wie zugesagt.' },
] as const;
export type BranchenId = (typeof branchen)[number]['id'];
