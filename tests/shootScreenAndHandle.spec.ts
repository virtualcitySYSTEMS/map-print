import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { VcsUiApp } from '@vcmap/ui';
import { renderScreenshot } from '@vcmap/core';
import createAndHandleBlob, {
  renderMapCanvas,
} from '../src/screenshot/shootScreenAndHandle.js';

vi.mock('@vcmap/core', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  renderScreenshot: vi.fn(),
}));

const renderMock = vi.mocked(renderScreenshot);

type Deferred = {
  promise: Promise<HTMLCanvasElement>;
  resolve: (canvas: HTMLCanvasElement) => void;
  reject: (error: Error) => void;
};

function createDeferred(): Deferred {
  let resolve!: Deferred['resolve'];
  let reject!: Deferred['reject'];
  const promise = new Promise<HTMLCanvasElement>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function flush(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

describe('shootScreenAndHandle', () => {
  describe('renderMapCanvas', () => {
    let app: VcsUiApp;
    let renders: Deferred[];

    beforeEach(() => {
      app = new VcsUiApp();
      renders = [];
      renderMock.mockReset();
      renderMock.mockImplementation(() => {
        const deferred = createDeferred();
        renders.push(deferred);
        return deferred.promise;
      });
    });

    afterEach(() => {
      app.destroy();
    });

    it('should start a render only after the previous one finished', async () => {
      const first = renderMapCanvas(app, 100);
      const second = renderMapCanvas(app, 200);
      await flush();
      expect(renderMock).toHaveBeenCalledTimes(1);

      const firstCanvas = document.createElement('canvas');
      renders[0].resolve(firstCanvas);
      expect(await first).to.equal(firstCanvas);
      await flush();
      expect(renderMock).toHaveBeenCalledTimes(2);
      expect(renderMock.mock.calls[1][1]).to.equal(200);

      const secondCanvas = document.createElement('canvas');
      renders[1].resolve(secondCanvas);
      expect(await second).to.equal(secondCanvas);
    });

    it('should create the overlays in the queued step', async () => {
      const first = renderMapCanvas(app, 100);
      const getOverlays = vi.fn(() => Promise.resolve([undefined]));
      const second = renderMapCanvas(app, 100, getOverlays);
      await flush();
      expect(getOverlays).not.toHaveBeenCalled();

      renders[0].resolve(document.createElement('canvas'));
      await first;
      await flush();
      expect(getOverlays).toHaveBeenCalledOnce();

      const secondCanvas = document.createElement('canvas');
      renders[1].resolve(secondCanvas);
      // undefined overlays are skipped, so the rendered canvas is returned as is
      expect(await second).to.equal(secondCanvas);
    });

    it('should continue with the next render if a render fails', async () => {
      const first = renderMapCanvas(app, 100);
      const second = renderMapCanvas(app, 100);
      await flush();

      renders[0].reject(new Error('failed'));
      await expect(first).rejects.toThrow('failed');
      await flush();
      expect(renderMock).toHaveBeenCalledTimes(2);

      const secondCanvas = document.createElement('canvas');
      renders[1].resolve(secondCanvas);
      expect(await second).to.equal(secondCanvas);
    });

    it('should continue with the next render if creating the overlays fails', async () => {
      const first = renderMapCanvas(app, 100, () =>
        Promise.reject(new Error('overlay failed')),
      );
      await expect(first).rejects.toThrow('overlay failed');
      expect(renderMock).not.toHaveBeenCalled();

      const second = renderMapCanvas(app, 100);
      await flush();
      const secondCanvas = document.createElement('canvas');
      renders[0].resolve(secondCanvas);
      expect(await second).to.equal(secondCanvas);
    });
  });

  describe('createAndHandleBlob', () => {
    let app: VcsUiApp;

    beforeEach(() => {
      app = new VcsUiApp();
      renderMock.mockReset();
      renderMock.mockImplementation(() =>
        Promise.resolve(document.createElement('canvas')),
      );
    });

    afterEach(() => {
      app.destroy();
    });

    it('should throw a translated error if no blob could be created', async () => {
      await expect(
        createAndHandleBlob(app, 100, () => Promise.resolve(null), 'map.jpg'),
      ).rejects.toThrow('print.image.failed');
    });

    it('should neither render nor create a blob if aborted while waiting in the render queue', async () => {
      let resolveBlocking!: (canvas: HTMLCanvasElement) => void;
      renderMock.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveBlocking = resolve;
        }),
      );
      // a render still running, e.g. of a PDF
      const blocking = renderMapCanvas(app, 100);
      const controller = new AbortController();
      const createBlob = vi.fn(() => Promise.resolve(new Blob(['jpg'])));
      const exported = createAndHandleBlob(
        app,
        100,
        createBlob,
        'map.jpg',
        undefined,
        controller.signal,
      );
      controller.abort();
      resolveBlocking(document.createElement('canvas'));
      await blocking;

      await expect(exported).rejects.toMatchObject({ name: 'AbortError' });
      expect(renderMock).toHaveBeenCalledOnce();
      expect(createBlob).not.toHaveBeenCalled();
    });

    it('should not create a blob if aborted while rendering', async () => {
      let resolveRender!: (canvas: HTMLCanvasElement) => void;
      renderMock.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRender = resolve;
        }),
      );
      const controller = new AbortController();
      const createBlob = vi.fn(() => Promise.resolve(new Blob(['jpg'])));
      const exported = createAndHandleBlob(
        app,
        100,
        createBlob,
        'map.jpg',
        undefined,
        controller.signal,
      );
      await flush();
      expect(renderMock).toHaveBeenCalledOnce();

      controller.abort();
      resolveRender(document.createElement('canvas'));
      await expect(exported).rejects.toMatchObject({ name: 'AbortError' });
      expect(createBlob).not.toHaveBeenCalled();
    });
  });
});
