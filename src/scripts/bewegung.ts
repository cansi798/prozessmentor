import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let registriert = false;

function registrierePlugins(): void {
  if (registriert) return;
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
  registriert = true;
}

/**
 * Animiert die goldene Kugelbahn in Schritte.astro per ScrollTrigger + MotionPathPlugin.
 * Texte bleiben stets voll lesbar (opacity: 1), bewegt wird nur per transform.
 */
export function starteSchritteBewegung(wurzel: HTMLElement): () => void {
  registrierePlugins();

  const kugel = wurzel.querySelector<HTMLElement>('.schritt-kugel');
  const querPfad = wurzel.querySelector<SVGPathElement>('.spur-quer path');
  const hochPfad = wurzel.querySelector<SVGPathElement>('.spur-hoch path');
  const karten = [...wurzel.querySelectorAll<HTMLElement>('ol > li')];
  const nummern = [...wurzel.querySelectorAll<HTMLElement>('h3 span')];

  if (!kugel || karten.length === 0) return () => {};

  const mm = gsap.matchMedia();

  mm.add(
    {
      desktop: '(min-width: 768px)',
      mobil: '(max-width: 767px)',
      ruhig: '(prefers-reduced-motion: reduce)',
    },
    (context) => {
      const { desktop, ruhig } = context.conditions ?? {};
      if (ruhig) return;

      const pfad = desktop ? querPfad : hochPfad;
      if (!pfad) return;

      // Echte Pfadlänge nutzen, damit Linie und Kugel auch bei gestrecktem SVG exakt gleichauf laufen
      const laenge = pfad.getTotalLength();
      gsap.set(pfad, { attr: { 'stroke-dasharray': laenge, 'stroke-dashoffset': laenge } });
      gsap.set(kugel, { opacity: 1, x: 0, y: 0 });

      const schwellen = desktop ? [0.17, 0.5, 0.83] : [0.16, 0.5, 0.84];
      const erreicht = nummern.map(() => false);

      const blitzeNummer = (el: HTMLElement): void => {
        gsap.fromTo(
          el,
          {
            scale: 1,
            boxShadow: '0 0 0 0 rgb(255 184 77 / 0%)',
          },
          {
            scale: 1.2,
            boxShadow: '0 0 0 8px rgb(255 184 77 / 32%), 0 0 22px rgb(255 184 77 / 75%)',
            duration: 0.22,
            ease: 'power2.out',
            yoyo: true,
            repeat: 1,
            overwrite: 'auto',
            clearProps: 'transform,boxShadow',
          },
        );
      };

      // Linie zeichnen und goldene Kugel exakt auf der Spitze mitrollen (kein Pinning)
      const bahnTl = gsap.timeline({
        scrollTrigger: {
          trigger: wurzel,
          start: desktop ? 'top 78%' : 'top 76%',
          end: desktop ? 'bottom 66%' : 'bottom 60%',
          scrub: 0.35,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            for (let i = 0; i < nummern.length; i++) {
              if (!erreicht[i] && p >= schwellen[i]) {
                erreicht[i] = true;
                blitzeNummer(nummern[i]);
              } else if (erreicht[i] && p < schwellen[i] - 0.06) {
                erreicht[i] = false;
              }
            }
          },
        },
      });

      bahnTl
        .to(pfad, { attr: { 'stroke-dashoffset': 0 }, ease: 'none', duration: 1 }, 0)
        .to(
          kugel,
          {
            motionPath: {
              path: pfad,
              align: pfad,
              alignOrigin: [0.5, 0.5],
            },
            ease: 'none',
            duration: 1,
          },
          0,
        );

      // Karten gleiten sanft über transform ein, Deckkraft bleibt immer 1
      if (desktop) {
        gsap.from(karten, {
          y: 26,
          duration: 0.48,
          stagger: 0.09,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: wurzel,
            start: 'top 84%',
            once: true,
          },
        });
      } else {
        for (const karte of karten) {
          gsap.from(karte, {
            y: 18,
            duration: 0.38,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: karte,
              start: 'top 90%',
              once: true,
            },
          });
        }
      }
    },
    wurzel,
  );

  // Trigger-Positionen nach dem Laden der Schriften nachführen
  document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});

  return () => mm.revert();
}
