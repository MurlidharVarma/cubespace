# AR Assistant — Manual Test Protocol

The camera/AR flow can only be fully verified on real devices with a real
cube. Run this protocol before releases that touch `src/app/features/ar/`
or `src/app/core/services/{camera,scan,detection}*`.

## Device / lighting matrix

Run the full pass below in each combination:

| Device | Browser |
|---|---|
| Desktop with webcam | Chrome |
| Mid-range Android phone | Chrome (via LAN: `ng serve --host 0.0.0.0 --ssl`) |
| iPhone | Safari |

| Lighting |
|---|
| Bright daylight / near a window |
| Normal warm indoor lighting |
| Dim evening lighting (worst case — torch button should help) |

> Camera access requires HTTPS. For LAN testing use `ng serve --ssl` and
> accept the self-signed certificate on the device.

## Pass checklist

### Feed & tracking (every session)
- [ ] The full camera frame is shown; the cyan tracking box finds the cube
      wherever it is in the frame and follows it smoothly.
- [ ] With no cube in view, the box falls back to the centered position
      and dims; bringing the cube back re-locks within ~1 s.
- [ ] No video ever leaves the device (all processing is in-browser; the
      network tab shows no uploads).

> Tip: append `?mock-camera` to the /ar URL to exercise the whole scan UI
> with a synthetic feed on any machine — no camera needed.

### Scanning (manual per-face confirmation)
- [ ] The live 3x3 preview under the feed tracks what the camera sees and
      visibly matches the face being shown.
- [ ] "Capture this face" freezes a 3x3 preview; "Use this face" advances,
      "Retake" returns to live preview. Nothing ever captures on its own.
- [ ] Scan a solved cube: review screen shows a perfect net, validation
      passes.
- [ ] Scan a scrambled cube: review net matches reality sticker-for-sticker.
- [ ] Deliberately mis-hold one face (wrong rotation): validation flags the
      scan, manual correction on the net works, re-scan works.
- [ ] White vs yellow and red vs orange classified correctly in all three
      lighting conditions (this is the known-hard part).
- [ ] The "hold steadier" hint disappears once the phone is still.

### Guidance
- [ ] Beginner method: follow the full solve on the physical cube. The
      arrow's face and direction always match the letter shown.
- [ ] Auto-advance fires within ~1 s of completing each move while holding
      the cube in the frame (front face visible).
- [ ] Making a deliberate wrong turn shows the "looks off" hint within
      ~3 s; "Step back" recovers; completing correctly advances again.
- [ ] Whole-cube rotations (y) show the rotate banner and auto-advance
      after the rotation.
- [ ] Auto-detect OFF: "Did it — next" drives the whole solve manually.
- [ ] CFOP method: full solve; each F2L/OLL/PLL stage shows its case name.
- [ ] Cube solved at the end of the plan == physical cube solved. 🎉

### Robustness
- [ ] Occluding the cube with hands mid-turn never advances wrongly.
- [ ] Walking the cube out of frame: overlay dims/holds, no crash;
      returning to frame recovers.
- [ ] Backgrounding the app stops the camera (light turns off); returning
      to the page restores the intro state.
- [ ] Denying camera permission shows the fallback with manual entry.

### Performance
- [ ] Feed stays smooth (subjective ≥ 25 fps) on the mid-range phone.
- [ ] Phone does not heat up excessively during a 5-minute session.
