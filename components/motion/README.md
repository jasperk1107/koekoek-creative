# Motion-componenten

Vijf animaties voor de site van Koekoek Creative, in vanilla HTML, CSS en JS. Geen externe scripts of CDN's. Alles staat onder de prefix `.km-`.

## Laden

```html
<link rel="stylesheet" href="components/motion/motion.css">
<script src="components/motion/motion.js" defer></script>
```

Het script zoekt bij het laden alle elementen met `data-motion` en vult ze. Een mount die later in de pagina komt, start je met `KoekoekMotion.mount(element)` of `KoekoekMotion.mountAll(container)`.

Elk component start pas als het in beeld komt, pauzeert als het uit beeld is of het tabblad verborgen is, en laadt video's en afbeeldingen pas vlak voor het in beeld komt. `demo.html` toont alle mounts onder elkaar.

## Mountpoints

| Mount | Wat het toont |
| --- | --- |
| `<div data-motion="hero-sollicitanten"></div>` | iPhone met het hele proces: drie vacature-advertenties als story (ADG Emmen, BouwFix Noord, Raamtechniek Zwiers), een tik op de laatste, de vacaturewebsite van Raamtechniek Zwiers, daarna vijf meldingen "Nieuwe sollicitant" op het lockscreen met oplopende badge. Lus van 17 seconden. Intechneau komt er niet in voor. |
| `<div data-motion="vsl"></div>` | Video sales letter in kinetische typografie, 48 seconden, 12 scènes. Play en pauze, opnieuw, klikbare segmenten, autoplay in beeld. Het slot heeft twee knoppen. De advertentiescène toont drie ads naast elkaar: BouwFix Noord, EEW en Raamtechniek Zwiers. Van Intechneau staat alleen het logo in de logorij van de eerste scène. |
| `<div data-motion="flow-intechneau"></div>` | Telefoon met advertentie, vacaturewebsite met quiz en de mail "Nieuwe sollicitant: Installatiemonteur". Drie stapknoppen eronder. |
| `<div data-motion="flow-adg"></div>` | Hetzelfde voor ADG Groep: advertentie Veendam, het formulier in vier vragen, gegevens en extra informatie, en de mail "Nieuwe sollicitant: Verkoopadviseur Veendam". |
| `<div data-motion="flow-bouwfix"></div>` | Extra: alleen de vacature-advertentie van BouwFix Noord in de telefoon. |
| `<div data-motion="tool-bremer"></div>` | Extra: de 3D-tool van Bremer Dakkapellen. De breedte schuift van 2 naar 4 meter, het ontwerp groeit mee, daarna schuift de offerte als PDF in beeld. Verhouding 16:10, vult de breedte van de container. Past in `.laptop__scherm` op de plek van `img/bremer-3d.webp`. |

De sollicitanten in de flows zijn voorbeelden met voornaam en initiaal, en dragen het label "Voorbeeld". De offerte van Bremer is een voorbeeld zonder bedrag.

## Attributen

Alle attributen zijn optioneel.

**Alle telefoons (hero en flows)**

- `data-tone="dark"` of `"light"`: kleur van labels, schaduw en gloed. Zonder attribuut leest het script de tekstkleur van het ouderelement: witte tekst geeft `dark`.
- `--km-phone-w` (CSS-variabele op de mount): breedte van de telefoon. De hoogte is 2,097 keer de breedte. Alles in het scherm schaalt mee.

**hero-sollicitanten**

- `data-variant="meldingen"`: alleen het lockscreen met de meldingen, zonder stories en website.
- `data-functies="Productiemedewerker|Verkoopadviseur|Timmerman|Operator|Monteur"`: de functies in de meldingen, gescheiden door `|`.

**flows**

- `data-video` en `data-poster`: een andere advertentievideo (mp4, 9:16) met poster.
- `data-overlay="off"` (alleen `flow-bouwfix`): verbergt de tekstlabels over de video.

**vsl**

- `data-bedrijven` (20) en `data-medewerkers` (43): de cijfers in de eerste scène.
- `data-belofte`: de belofte in scène 2 en het slot. Standaard "Jouw vacature binnen 8 weken ingevuld."
- `data-termijn="uit"`: belofte zonder termijn, "Wij vinden jouw volgende collega."
- `data-garantie` ("Niemand aangenomen? Dan werken wij") en `data-garantie-nadruk` ("100% gratis.").
- `data-cta` ("Gratis voorbeeldcampagne binnen 6 uur") en `data-cta-2` ("Terugbelverzoek Jasper").
- `data-href-aanbod` (`#aanbod`) en `data-href-terugbellen` (`#terugbellen`).

## Maten

- Telefoons zijn zonder `--km-phone-w` 300 px breed (hero 310 px). Getest van 204 tot 310 px. Op 214 px is de tweede regel van een melding ongeveer 9 px hoog.
- De VSL neemt de breedte van zijn container. Onder 720 px staat hij staand (350 bij 464 px op een telefoon), daarboven liggend in 16:8,6. Getest op 350, 720, 1097 en 1180 px.
- Getest op viewports van 360 tot 1512 px. Geen horizontale scroll.

## Lettertype en kleuren

De componenten gebruiken het lettertype van de pagina (Outfit). Met `--km-font` op de mount of een ouder zet je een ander lettertype. De kleuren staan als variabelen bovenaan `motion.css`: `--km-ink`, `--km-ink-deep`, `--km-green`, `--km-mint`, `--km-surface`.

## Minder beweging

Bij `prefers-reduced-motion: reduce` draait er geen animatie. De hero toont de vijf meldingen, de flows tonen per stap een stilstaand beeld dat je met de stapknoppen wisselt, de VSL wordt een stapper per scène, en de Bremer-tool toont het eindbeeld met de offerte.

## Media

`media/` is 3,3 MB. De ads van BouwFix, EEW en Raamtechniek zijn ontwerp-exports; of ze live hebben gestaan is niet bekend. De vacaturewebsite van Raamtechniek is een concept.

| Bestand | Bron |
| --- | --- |
| `ad-intechneau.mp4` | `~/Downloads/Intechneau installatiemonteur animatie/installatiemonteur-ruinen_foto-origineel_9x16.mp4` |
| `ad-adg-veendam.mp4` | `~/Downloads/ADG Veendam verkoopadviseur ads/Vacature/ad8_verkoopadviseur_vacature_9x16.mp4` |
| `ad-adg-emmen.mp4` | kopie van `video/adg-vac-emmen.mp4` uit de site |
| `ad-bouwfix.mp4` | `~/Downloads/Ads BouwFix/Higgsfield-warp/warp-team-A_9x16.mp4` |
| `ad-bouwfix-story.webp`, `ad-bouwfix-feed.webp` | `~/Downloads/Bouwfix Noord Ads/rv1b-1.png` en `rv1b.png` |
| `ad-zwiers-story.webp`, `ad-zwiers-feed.webp` | `~/Downloads/Zwiers raamtechniek\/Instagram post - 40.png` en `Frame 571.png` |
| `ad-eew-feed.webp` | `~/Downloads/EEW/Frame 582.png` |
| `lp-zwiers.webp` | schermopname van `~/Documents/Klanten/Raamtechniek Zwiers/funnels/operator-productiemedewerker/funnel.html`, met alleen kopvariant A |
| `lp-intechneau.webp`, `int-*.webp` | schermopnamen van de vacaturewebsite en quiz van Intechneau |
| `lp-adg.webp`, `adg-*.webp` | schermopnamen van `formulieren.adggroep.nl/veendam-verkoper/`. De stap "extra informatie" is nagebouwd in HTML. |
| `bremer-*.webp` | schermopnamen van de 3D-tool van Bremer bij 2,00 tot 4,00 m |
| `logo-adg.svg`, `logo-bremer.svg`, `logo-zwiers.webp` | `img/logos/kleur/` uit de site |

De logo's in de eerste VSL-scène komen uit `img/logos/` van de site zelf.

## Testen

`el.__km` is de instantie van een mount. Hero, flows en de Bremer-tool hebben een tijdlijn: `el.__km.tl.seek(0); el.__km.tl.step(6500)` zet de animatie op 6,5 seconde. `el.__km.pause()` en `el.__km.play()` stoppen en starten hem.
