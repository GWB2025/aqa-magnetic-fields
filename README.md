# Magnetic fields · v1.1

[**Open the study site and watch the films**](https://gwb2025.github.io/aqa-magnetic-fields/)

An online and offline study pack for **AQA A-level Physics 7408, section 3.7.5**. Three one-minute films introduce six topics. The 16-page guide develops the calculations, and the interactive lab lets you test predictions for required practicals 10 and 11.

## Study offline

1. [Download the study pack as a ZIP](https://github.com/GWB2025/aqa-magnetic-fields/archive/refs/heads/main.zip) and extract the whole folder.
2. Open **Start-Here.html** in your browser. Keep the videos, lab and PDF alongside it so that the links work.
3. Watch a film, work through the corresponding pages and try the self-check before revealing the answer.

The films have on-screen captions and AI narration using the Frederick Surrey voice from [ElevenLabs](https://elevenlabs.io/). Each transcript is available below its film. The lessons work offline without installation. External resources need an internet connection.

## Study sessions

| Film | Topics | Guide |
| --- | --- | --- |
| [1 · Forces and charges](01-Forces-and-Charges.mp4) | Forces on wires, Fleming’s left-hand rule and circular particle paths | pp. 2–3 |
| [2 · Flux and induction](02-Flux-and-Induction.mp4) | Flux linkage, search coils, Faraday’s law and generators | pp. 4–5 |
| [3 · AC and transformers](03-AC-and-Transformers.mp4) | Oscilloscope traces, RMS values and transmission losses | pp. 6–7 |

[Open the study guide](Magnetic-Fields-Study-Guide.pdf) for the practical worksheets on pages 8–9 and quick check answers on page 10. Allow 35 minutes for the **30-mark practice paper** on pages 11–12. The worked mark scheme follows on pages 13–14. The final two pages cover fluxgate magnetometers and a formula sheet.

## Two experiments to try

Open the [online lab](https://gwb2025.github.io/aqa-magnetic-fields/Magnetic-Fields-Lab.html) or **Magnetic-Fields-Lab.html** in your extracted folder. Choose **Record reading** to add a row. Use **New series** when changing the variable under investigation. **Reset controls** keeps your readings. Select an earlier series to review it.

- **[Practical 10 · Force on a wire](https://gwb2025.github.io/aqa-magnetic-fields/Magnetic-Fields-Lab.html#pr10)**. Set the field to 250 mT and the active length to 100 mm. Compare +2 A with −2 A. What does the sign of the balance change tell you about the force on the wire?
- **[Practical 11 · Search coil](https://gwb2025.github.io/aqa-magnetic-fields/Magnetic-Fields-Lab.html#pr11)**. Keep the coil still during each measurement. Set the normal to 60° and then 120° relative to the positive field axis. Compare the peak-to-peak voltage and the signed emf at 90° phase.
- **Generator extension**. Switch to the rotating coil in a steady field. At which angles does the emf reach its greatest magnitude?

### Exporting results

Use **Save series CSV** for the selected series or **Save all CSV** for all series in the current practical. Export each practical separately before closing or reloading the lab. For a graph, keep the other control variables fixed.

| Investigation | Horizontal axis | Vertical axis |
| --- | --- | --- |
| Force against current | A · Current in A | F · Force in N |
| Search coil against absolute cosine | E · Absolute cosine of the tilt | F · Peak-to-peak voltage in mV |

The wire graph displays millinewtons. A gradient of 25 mN/A is 0.025 N/A. For the search coil, keep the signed cosine in column D for interpreting polarity. At 60° and 120° the peak-to-peak readings coincide on the absolute cosine plot.

The lab uses idealised models. The AQA practical endorsement requires hands-on work with real apparatus.

## Revision history

- **v1.1** fixes the timing of the positive-charge diagram in film 1 and compares two stationary search coils in film 2. It also clarifies signed flux, instantaneous emf and balance readings, adds links between the lessons, PDF and lab, and separates experimental series and CSV exports.
- **v1.0** introduced the [original three films, lab and study guide](https://github.com/GWB2025/aqa-magnetic-fields/tree/1de486eb5055491487a2415053b6a7ca0368f97c).

## Checks for contributors

GitHub Pages serves the root of `main`. After editing `Start-Here.html`, copy it to `index.html` so the online and offline lessons stay in sync.

Run the tests from the repository root with Node.js 20 or later. No additional packages are required.

```sh
node --test tests/*.test.cjs
```

The checks cover the physics calculations, lab controls, CSV export, links, guide page count, transcript timings and the presence of audio and video tracks. After changing a film, also play it to check that the narration follows the captions.

## References

This is an independent study resource. The lesson plan follows the [AQA subject specification](https://www.aqa.org.uk/subjects/physics/a-level/physics-7408/specification/subject-content/fields-and-their-consequences-a-level-only) and [practical assessment requirements](https://www.aqa.org.uk/subjects/physics/a-level/physics-7408/specification/practical-assessment).
