# Harry's flight portrait

[Harry.blend](Harry.blend) contains the working mesh, vertex colours, expression keys, curved lenses, studio camera and lights. The game uses [harry-head.bin](../assets/harry-head.bin) directly. Both files are ready to use.

## How the face was fitted

The [Photohuman solver](https://github.com/super3/photohuman/blob/43bc0b604990d383b2c3f5d2e1f19e7a4cd9fce2/docs/PHOTO.md) measured 729 landmarks from the single frontal close-up. The estimated face size was 599 pixels, with a median reprojection error of 2.44 pixels on the points used by the solver. This measures agreement with detected points in that view. It cannot establish likeness from other angles.

The [offline fit](../tools/fit-head.mjs) uses the local Photohuman checkout in Chrome. Playwright intercepts requests and serves its JS, models and WebAssembly from disk. The fitted head, camera, albedo and relief stay in the specified scratch directory. Keep those outputs private.

The [Blender script](../tools/build_head.py) retains the fitted head, trims the neck to the collar and uses two passes of Loop subdivision. It blends the fitted skin with colour from the camera projection, masking out the photographed frames. Short rays against the mesh add contact shadows in creases. The hair, brows and glasses are independent surfaces. The fitted eyelid displacement and the custom glance animate on the GPU. Blender's studio lights and the game lighting produce different highlights.

For the small lake reflection, the exporter saves the original connectivity of the face and corneas before subdivision. The reflection uses these indices with the thick hair locks and wire frames. The main camera always draws the subdivided face, strand geometry and clear lenses.

## Optional regeneration

The build used Blender 5.2.1, Chrome, Playwright and Node. These commands overwrite the two portrait assets. They expect the exact supplied 1280 × 853 JPEG, in its original framing. Keep the image and intermediate files outside the game folder.

From the project root, point `PH` to a separate [Photohuman checkout](https://github.com/super3/photohuman/tree/43bc0b604990d383b2c3f5d2e1f19e7a4cd9fce2) at commit `43bc0b604990d383b2c3f5d2e1f19e7a4cd9fce2`. Set `PHOTO` to the full JPEG path and `FIT` to a fresh scratch directory. If Playwright is installed elsewhere, set `PLAYWRIGHT_MODULE` to its absolute index.mjs path.

```sh
node tools/fit-head.mjs "$PH" "$FIT" "$PHOTO"
blender --background --factory-startup --python-exit-code 1 --python tools/build_head.py -- "$PH" "$FIT" "$PHOTO"
npm test
```

See [NOTICE.txt](NOTICE.txt), [GNM.txt](GNM.txt) and [Photohuman.txt](Photohuman.txt). Copies are embedded in the Blender file. Review [Photohuman's photo guidance](https://github.com/super3/photohuman#people-from-photos) before sharing a likeness.
