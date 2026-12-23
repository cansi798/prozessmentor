/** Macht aus dem fertigen Seiteninhalt eine schlanke Textfassung für KI-Assistenten. Gleicher Inhalt, keine eigenen Aussagen. */
const zeichen = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", '#x27': "'" };
const text = (s) => s.replace(/<\/span>/g, ' ').replace(/<[^>]+>/g, '').replace(/&(#?\w+);/g, (a, n) => zeichen[n] ?? a).replace(/\s+/g, ' ').trim();

export function alsMarkdown(html, adresse) {
  const kopf = text(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
  let t = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
  t = t.replace(/<(script|style|svg|form|button|template|noscript)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<a\b[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_, ziel, inhalt) => {
      const u = new URL(ziel, adresse).href;
      const h = inhalt.match(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/);
      return h ? `<h${h[1]}>${h[2]}</h${h[1]}>${inhalt.replace(h[0], '')}<p>${u}</p>` : `<li>[${text(inhalt)}](${u})</li>`;
    })
    .replace(/<summary[^>]*>([\s\S]*?)<\/summary>/g, '<h3>$1</h3>')
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/g, (_, n, i) => `\n\n${'#'.repeat(+n)} ${text(i)}\n\n`)
    .replace(/<li[^>]*>/g, '\n- ').replace(/<\/(p|li|div|section|ol|ul|details)>/g, '\n\n').replace(/<[^>]+>/g, '');
  const zeilen = t.split('\n').map(text).filter((z) => z && z !== '-');
  return `${zeilen.join('\n\n').replace(/^(- .*)\n\n(?=- )/gm, '$1\n')}\n\nQuelle: [${kopf}](${adresse})\n`;
}
