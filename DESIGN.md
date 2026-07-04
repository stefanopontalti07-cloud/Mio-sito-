# DESIGN.md

## Scena

Alba sul Garda: lago blu profondo, ferma, prima luce arancio sul bordo delle montagne. Il blu è la superficie, l'arancio è l'azione.

## Colori (OKLCH, drenched dark)

| token | valore | ruolo |
|---|---|---|
| `--bg` | `oklch(0.16 0.03 240)` | corpo pagina, lago di notte |
| `--surface` | `oklch(0.20 0.035 238)` | pannelli, righe servizio |
| `--ink` | `oklch(0.96 0.005 230)` | testo primario |
| `--ink-2` | `oklch(0.78 0.02 230)` | testo secondario |
| `--sky` | `oklch(0.75 0.08 230)` | primario freddo, link, dettagli |
| `--dawn` | `oklch(0.72 0.17 45)` | accento CTA, hover, selection |

Strategia: Committed — il blu profondo copre tutta la superficie, l'arancio compare solo dove si agisce.

## Tipografia

Una famiglia: **Archivo variabile** (wdth 62–125, wght 100–900).

- Display: wdth 125, wght 850, maiuscolo, tracking -0.02em.
- Body: wdth 100, wght 400/500, max 70ch.
- Scala ≥1.25, heading fluidi con clamp().

## Motion

- Hero: titolo entra a righe (slide-up mascherato), CSS puro al load.
- Marquee servizi infinito (pausa hover, spenta con reduced-motion).
- Righe servizi: fill che sale da sotto on hover, freccia che scorre.
- Reveal on scroll via IntersectionObserver: solo enhance (`html.js` gate), contenuto visibile di default.
- `prefers-reduced-motion: reduce` → tutto istantaneo.

## Video hero

`filter: grayscale(1) brightness(.55) contrast(1.1)` + overlay gradiente blu: la clip diventa texture in palette, qualunque cosa contenga.

## Layout

- Nome gigante a tutta larghezza nel hero (masthead da poster).
- Servizi: righe tipografiche grandi (no card grid).
- Processo: 3 passi numerati (sequenza reale → numeri legittimi).
- Mobile: masthead ridimensionato con clamp/vw, righe → blocchi, niente hover-dipendenze.
