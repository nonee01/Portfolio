# Portfolio

My personal site, in [English](https://yassine-elaidous.vercel.app) and in
[French](https://yassine-elaidous.vercel.app/fr). It is drawn like a technical
plate, with black lines on white paper and colour only where the physics needs
it.

[![One camera take past the five machines](media/loops/take.webp)](https://yassine-elaidous.vercel.app)

Scrolling moves one camera around five machines from my projects.

- A Ferrari SF-23 with the pressure and airflow of an OpenFOAM simulation
- The station we built to inspect spot welds, assembled and exploded
- A brake gear motor, cut open and then taken apart shaft by shaft
- A motor drive on its flywheel bench. The camera follows the current through
  the circuit board, the motor and back
- A spherical pendulum solved live, which you can grab and throw

![The gear motor taken apart](media/loops/gear.webp) ![The pendulum and its rosette](media/loops/pendulum.webp)

Below them come the parts list with all my projects, a short about section and
the CV. The button at the top right changes the language of the page and of the
CV without reloading.

## How it works

It uses Next.js 14, three.js, Tailwind and framer-motion.

| Where | What |
|---|---|
| `lib/content.ts`, `lib/content.fr.ts` | Every word of the site. The build stops when something has no French version |
| `lib/language.tsx` | Swaps the language in place |
| `lib/shots.ts` | The camera path |
| `lib/machine.ts` | Line drawing, section cuts and trails |
| `lib/pendulum.ts` | The pendulum solver |
| `lib/melody.ts` | The opening sound, synthesised in the browser |
| `components/stage.tsx` | The 3D scene. It rebuilds itself when the device drops the graphics |

## Running it

```bash
pnpm install
pnpm dev
```

The camera path and the pendulum have their own checks.

```bash
node lib/shots.test.ts
node lib/pendulum.test.ts
```

Vercel publishes the site from the `default` branch.

## Credits

Car model by [Redgrund](https://sketchfab.com/3d-models/scuderia-ferrari-f1-sf23-2023-ecb0f812bc454331bbe721655b0780ec),
simplified, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
