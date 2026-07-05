# CubeSpace

Learn to solve the Rubik's Cube — interactive 3D lessons, the complete CFOP
algorithm library, and an AR camera assistant that reads your cube and
guides every turn until it's solved.

**Features**

- 🎓 Beginner (layer-by-layer) method in 7 interactive lessons
- 📚 Full CFOP library: 41 F2L, 57 OLL, 21 PLL cases, every case playable
  in 3D with step/scrub/speed controls
- 🧠 Built-in solvers: guidance plans in beginner or CFOP style for any
  scanned or hand-entered cube (validated against thousands of scrambles)
- 📷 AR solve assistant: scan all six faces with the camera (each face
  confirmed by you before it counts), then follow live 3D arrows; the app
  tracks the cube anywhere in the frame and advances as you turn
- 🔒 All camera processing happens in your browser — no video or images
  ever leave the device
- 📱 Installable offline-capable PWA, responsive from phones to desktops

## Development

Requires Node 22+.

```bash
npm install
npm start          # dev server on http://localhost:4200
npm test           # unit tests (Vitest)
SOAK=1 npm test    # extended 1000-scramble solver soak
npx ng lint        # ESLint
npm run build      # production build in dist/cubespace
```

To try the camera/AR flow from a phone on your LAN (camera requires HTTPS):

```bash
npx ng serve --host 0.0.0.0 --ssl
```

To exercise the scan UI without any camera, open `/ar?mock-camera` — a
synthetic cube feed drives the whole flow.

See [docs/ar-test-protocol.md](docs/ar-test-protocol.md) for the manual
device test checklist.

## Docker

```bash
docker build -t cubespace .
docker run --rm -p 8080:80 cubespace
```

The image is a static nginx server (~10 MB of app assets). The AR camera
feature requires a secure context — put the container behind any
TLS-terminating reverse proxy (Caddy, Traefik, nginx, a cloud load
balancer) in production.

## Architecture (short version)

- `src/app/core/cube/` — framework-free cube domain: NxN facelet engine
  with geometrically derived move permutations, notation parser, cubie
  model + validation, stage solvers (beginner & CFOP), case recognizers,
  and an exact IDDFS cross search.
- `src/app/data/` — algorithm cases and lessons. Case states are *computed*
  from each algorithm's inverse, so diagrams, the 3D player and the
  recognizers can never disagree with the data.
- `src/app/shared/` — design-system UI kit, the Three.js cube viewer
  (model-driven: cubies never drift), 2D case diagrams, algorithm player.
- `src/app/features/` — lazy routes: home, learn, algorithms, solve, AR,
  settings.
- Solver (Kociemba-style, via `cube-solver`) runs in a Web Worker for
  scramble generation; guidance plans come from the in-house stage solvers.
