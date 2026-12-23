import { expect, test } from 'vitest';
import { alsMarkdown } from './markdown.mjs';

test('Textfassung übernimmt Überschriften, Fragen und Links, aber keine Bedienelemente', () => {
  const md = alsMarkdown('<title>T &amp; S</title><nav>weg</nav><main><h1>Ihre <em>Kunden</em></h1><p>Text &amp; mehr</p><button>Klick</button><script>x()</script><details><summary>Frage?</summary><p>Antwort.</p></details><a href="/b/">Zur Seite</a></main>', 'https://x.de/a/');
  expect(md).toBe('# Ihre Kunden\n\nText & mehr\n\n### Frage?\n\nAntwort.\n\n- [Zur Seite](https://x.de/b/)\n\nQuelle: [T & S](https://x.de/a/)\n');
});
