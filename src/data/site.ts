/** Alles, was vor dem Livegang vom Inhaber kommen muss, steht hier. Leer = noch nicht eingerichtet. */
export const site = {
  name: 'Prozessmentor',
  /** Erst auf true, wenn Impressum, Datenschutz und Buchung vollständig sind. Vorher: noindex auf allen Seiten. */
  indexieren: false,
  /** Direktlink zur Terminauswahl, z. B. eines vorhandenen Buchungsdienstes */
  buchungUrl: '',
  buchungAnbieter: '',
  /** Server-Endpunkt für den Detailbericht (POST, JSON) */
  berichtEndpunkt: '',
};
