import type { VcsUiApp } from '@vcmap/ui';
import { downloadURI } from '@vcmap/ui';
import { renderScreenshot } from '@vcmap/core';
import type { CanvasAndPlacement } from '../pdf/pdfCreator.js';

/**
 * Adds elements as overlays on the main Map canvas.
 * @param mapCanvas The canvas of the Map.
 * @param overlays The elements to overlay on the Map.
 * @returns The Map canvas with the elements overlaying it.
 */
function addOverlayCanvasToMap(
  mapCanvas: HTMLCanvasElement,
  overlays: CanvasAndPlacement[],
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = mapCanvas.width;
  canvas.height = mapCanvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(mapCanvas, 0, 0, mapCanvas.width, mapCanvas.height);
  overlays.forEach((overlay) => {
    ctx.drawImage(
      overlay.canvas,
      overlay.placement.coords.x * canvas.width,
      overlay.placement.coords.y * canvas.height,
      overlay.placement.size.width * canvas.width,
      overlay.placement.size.height * canvas.height,
    );
  });
  return canvas;
}

/**
 * Creates the elements to overlay on the Map canvas. Entries that are undefined are skipped.
 */
export type OverlaysCreator = () => Promise<(CanvasAndPlacement | undefined)[]>;

// The end of the last queued render, see renderMapCanvas.
let renderQueue: Promise<unknown> = Promise.resolve();

/**
 * Renders the active map to a canvas of the given width (the height follows the
 * aspect ratio of the map) and draws the overlays on top of it.
 * Renders are run one after the other, whoever starts them: renderScreenshot temporarily
 * changes shared map state (resolution scale / map size) and restores the value it captured
 * at its start, so overlapping renders would leave the map in a wrong state.
 * @param app The VcsUiApp instance
 * @param width The width of the canvas in pixels
 * @param getOverlays Creates the elements to overlay on the Map canvas. Called in the same
 * queued step as the render, so the overlays match the rendered map.
 * @returns The rendered map canvas.
 */
export function renderMapCanvas(
  app: VcsUiApp,
  width: number,
  getOverlays?: OverlaysCreator,
): Promise<HTMLCanvasElement> {
  const result = renderQueue.then(async () => {
    const overlays = ((await getOverlays?.()) ?? []).filter(
      (o): o is CanvasAndPlacement => !!o,
    );
    const canvas = await renderScreenshot(app, width);
    return overlays.length ? addOverlayCanvasToMap(canvas, overlays) : canvas;
  });
  // a failed render must not block the following ones
  renderQueue = result.catch(() => undefined);
  return result;
}

/**
 * Downloads a blob and releases the object URL afterwards.
 * @param blob The blob to download.
 * @param fileName Name of the file that is downloaded.
 */
export function downloadAndRevokeBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  downloadURI(url, fileName);
  // release object URL since it is no longer needed -> can't be open in new tab.
  URL.revokeObjectURL(url);
}

/**
 * Function that creates a screenshot and applies the blobCreator function on the canvas which is returned by the screenshotCreator.
 * @param app The VcsUiApp instance
 * @param width The width of the screenshot in pixels
 * @param createBlob Function for creating a blob.
 * @param fileName Name of the file that is downloaded.
 * @param getOverlays Creates the elements to overlay on the Map canvas, see renderMapCanvas.
 * @param signal Aborted when the result is no longer wanted, e.g. the window was closed. Nothing is
 * rendered or downloaded after that; the returned promise rejects with signal.reason.
 * @throws A translated error if no blob could be created, e.g. because the canvas is too large.
 */
export default async function createAndHandleBlob(
  app: VcsUiApp,
  width: number,
  createBlob: (
    canvas: HTMLCanvasElement,
    translate: (s: string) => string,
  ) => Promise<Blob | null>,
  fileName: string,
  getOverlays?: OverlaysCreator,
  signal?: AbortSignal,
): Promise<void> {
  const canvas = await renderMapCanvas(app, width, async () => {
    // aborted while waiting in the render queue
    signal?.throwIfAborted();
    return getOverlays ? getOverlays() : [];
  });
  signal?.throwIfAborted();
  const blob = await createBlob(canvas, (s) => app.vueI18n.t(s));
  signal?.throwIfAborted();
  // canvas.toBlob returns null if the canvas is too large to be encoded
  if (!blob) {
    throw new Error(app.vueI18n.t('print.image.failed'));
  }
  downloadAndRevokeBlob(blob, fileName);
}
