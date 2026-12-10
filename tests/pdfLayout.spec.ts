import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getLogger } from '@vcsuite/logger';
import type { VcsPlugin } from '@vcmap/ui';
import { NotificationType, VcsUiApp } from '@vcmap/ui';
import { renderScreenshot } from '@vcmap/core';
import { renderMapCanvas } from '../src/screenshot/shootScreenAndHandle.js';
import {
  checkPdfLayoutProvider,
  checkPdfLayoutResult,
  createPdfLayoutContext,
  getPdfLayoutProvider,
  PDF_LAYOUT_API_VERSION,
} from '../src/pdf/pdfLayout.js';
import type { PdfLayoutOptions } from '../src/pdf/pdfLayout.js';
import type { PrintConfig } from '../src/common/configManager.js';
import { getConfigAndState, validate } from '../src/common/configManager.js';
import { OrientationOptions } from '../src/common/orientationOptions.js';
import getDefaultOptions from '../src/defaultOptions.js';
import { name as printPluginName } from '../package.json';

vi.mock('@vcmap/core', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  renderScreenshot: vi.fn(),
}));

// no map is active in the tests
vi.mock('../src/common/util.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getMapElement: (): HTMLElement => document.createElement('div'),
}));

const renderMock = vi.mocked(renderScreenshot);

function flush(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function createPlugin(
  name: string,
  extra: Record<string, unknown> = {},
): VcsPlugin<object, object> {
  return { name, version: '1.0.0', mapVersion: '^6.2', ...extra };
}

function getConfig(config: PrintConfig = {}): Required<PrintConfig> {
  return getConfigAndState(config, getDefaultOptions()).config;
}

const options: PdfLayoutOptions = {
  format: 'A4',
  orientation: OrientationOptions.PORTRAIT,
  ppi: 150,
  title: 'title',
  description: 'description',
  printLegend: false,
  printFeatureInfo: false,
};

describe('custom PDF layouts', () => {
  describe('pdfLayoutProvider config', () => {
    it('should default to an empty provider name', () => {
      expect(getConfig().pdfLayoutProvider).to.equal('');
    });

    it('should parse the provider name', () => {
      expect(
        getConfig({ pdfLayoutProvider: '@customer/layout' }).pdfLayoutProvider,
      ).to.equal('@customer/layout');
    });

    it('should accept a string in validate', () => {
      const errorSpy = vi.spyOn(getLogger(printPluginName), 'error');
      validate({ pdfLayoutProvider: '@customer/layout' });
      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });

    it('should log an error in validate for a non-string', () => {
      const errorSpy = vi.spyOn(getLogger(printPluginName), 'error');
      validate({ pdfLayoutProvider: 5 as unknown as string });
      expect(errorSpy).toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });

  describe('getPdfLayoutProvider', () => {
    let app: VcsUiApp;

    beforeEach(() => {
      app = new VcsUiApp();
    });

    afterEach(() => {
      app.destroy();
    });

    it('should return undefined if no provider is configured', () => {
      const addSpy = vi.spyOn(app.notifier, 'add');
      expect(getPdfLayoutProvider(app, '')).to.be.undefined;
      expect(addSpy).not.toHaveBeenCalled();
    });

    it('should return undefined and notify the user if the provider plugin is not loaded', () => {
      const addSpy = vi.spyOn(app.notifier, 'add');
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.be.undefined;
      expect(addSpy).toHaveBeenCalledOnce();
      expect(addSpy.mock.calls[0][0].type).to.equal(NotificationType.WARNING);
    });

    function addProvider(pdfLayoutApi?: string): VcsPlugin<object, object> {
      const plugin = createPlugin('@customer/layout', {
        pdfLayoutApi,
        createPdf: (): Promise<null> => Promise.resolve(null),
      });
      app.plugins.add(plugin);
      return plugin;
    }

    it('should return the plugin if it supports the API version', () => {
      const plugin = addProvider(`^${PDF_LAYOUT_API_VERSION}`);
      const addSpy = vi.spyOn(app.notifier, 'add');
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.equal(plugin);
      expect(addSpy).not.toHaveBeenCalled();
    });

    it('should accept a range of several major versions', () => {
      const plugin = addProvider(`^0.1.0 || ^${PDF_LAYOUT_API_VERSION}`);
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.equal(plugin);
    });

    it('should return undefined and notify the user if the plugin does not support the API version', () => {
      addProvider('^0.1.0');
      const addSpy = vi.spyOn(app.notifier, 'add');
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.be.undefined;
      expect(addSpy).toHaveBeenCalledOnce();
      expect(addSpy.mock.calls[0][0].type).to.equal(NotificationType.WARNING);
    });

    it('should return undefined if the plugin does not declare pdfLayoutApi', () => {
      addProvider();
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.be.undefined;
    });

    it('should return undefined if pdfLayoutApi is not a valid range', () => {
      addProvider('not a range');
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.be.undefined;
    });

    it('should return undefined and notify the user if the plugin does not implement createPdf', () => {
      app.plugins.add(
        createPlugin('@customer/layout', {
          pdfLayoutApi: `^${PDF_LAYOUT_API_VERSION}`,
          createPDF: (): Promise<null> => Promise.resolve(null),
        }),
      );
      const addSpy = vi.spyOn(app.notifier, 'add');
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.be.undefined;
      expect(addSpy).toHaveBeenCalledOnce();
      expect(addSpy.mock.calls[0][0].type).to.equal(NotificationType.WARNING);
      expect(addSpy.mock.calls[0][0].message).to.include(
        'layoutProviderInvalid',
      );
    });

    it('should return undefined if createPdf is not a function', () => {
      app.plugins.add(
        createPlugin('@customer/layout', {
          pdfLayoutApi: `^${PDF_LAYOUT_API_VERSION}`,
          createPdf: {},
        }),
      );
      expect(getPdfLayoutProvider(app, '@customer/layout')).to.be.undefined;
    });
  });

  describe('checkPdfLayoutProvider', () => {
    const createPdf = (): Promise<null> => Promise.resolve(null);

    it('should accept a provider supporting the API version', () => {
      expect(
        checkPdfLayoutProvider({
          pdfLayoutApi: `^${PDF_LAYOUT_API_VERSION}`,
          createPdf,
        }),
      ).to.be.undefined;
    });

    it('should report a provider not supporting the API version as incompatible', () => {
      expect(
        checkPdfLayoutProvider({ pdfLayoutApi: '^0.1.0', createPdf }),
      ).to.equal('incompatible');
    });

    it('should report a missing, empty or invalid range as incompatible', () => {
      expect(checkPdfLayoutProvider({ createPdf })).to.equal('incompatible');
      expect(checkPdfLayoutProvider({ pdfLayoutApi: '', createPdf })).to.equal(
        'incompatible',
      );
      expect(
        checkPdfLayoutProvider({ pdfLayoutApi: 'not a range', createPdf }),
      ).to.equal('incompatible');
    });

    it('should report a compatible provider without createPdf as invalid', () => {
      expect(
        checkPdfLayoutProvider({ pdfLayoutApi: `^${PDF_LAYOUT_API_VERSION}` }),
      ).to.equal('invalid');
    });
  });

  describe('checkPdfLayoutResult', () => {
    let app: VcsUiApp;

    beforeEach(() => {
      app = new VcsUiApp();
    });

    afterEach(() => {
      app.destroy();
      vi.restoreAllMocks();
    });

    function check(result: unknown): ReturnType<typeof checkPdfLayoutResult> {
      return checkPdfLayoutResult(app, '@customer/layout', result);
    }

    it('should return null if the provider cancelled', () => {
      expect(check(null)).to.be.null;
    });

    it('should return the blob and file name of a valid result', () => {
      const blob = new Blob(['pdf']);
      expect(check({ blob, fileName: 'plan.pdf' })).to.deep.equal({
        blob,
        fileName: 'plan.pdf',
      });
    });

    it('should use map.pdf if the file name is missing or empty', () => {
      const blob = new Blob(['pdf']);
      expect(check({ blob })?.fileName).to.equal('map.pdf');
      expect(check({ blob, fileName: '' })?.fileName).to.equal('map.pdf');
    });

    it('should use map.pdf and log a warning if the file name is not a string', () => {
      const warningSpy = vi.spyOn(getLogger(printPluginName), 'warning');
      const result = check({ blob: new Blob(['pdf']), fileName: 5 });
      expect(result?.fileName).to.equal('map.pdf');
      expect(warningSpy).toHaveBeenCalledOnce();
      expect(warningSpy.mock.calls[0][1]).to.equal(5);
    });

    it('should throw a translated error and log the result if it is invalid', () => {
      const blob = new Blob(['pdf']);
      [blob, {}, undefined, { blob: 'pdf' }].forEach((result) => {
        const errorSpy = vi.spyOn(getLogger(printPluginName), 'error');
        expect(() => check(result)).to.throw('layoutProviderInvalidResult');
        expect(errorSpy).toHaveBeenCalledOnce();
        expect(errorSpy.mock.calls[0][1]).to.equal(result);
        errorSpy.mockRestore();
      });
    });
  });

  describe('createPdfLayoutContext', () => {
    let app: VcsUiApp;
    let controller: AbortController;
    let signal: AbortSignal;

    beforeEach(() => {
      app = new VcsUiApp();
      controller = new AbortController();
      ({ signal } = controller);
      renderMock.mockReset();
    });

    afterEach(() => {
      app.destroy();
    });

    it('should pass the PDF layout API version', () => {
      const context = createPdfLayoutContext(app, getConfig(), options, signal);
      expect(context.apiVersion).to.equal(PDF_LAYOUT_API_VERSION);
    });

    it('should pass a frozen copy of the options', () => {
      const context = createPdfLayoutContext(app, getConfig(), options, signal);
      expect(context.options).to.deep.equal(options);
      expect(context.options).to.not.equal(options);
      expect(Object.isFrozen(context.options)).to.be.true;
    });

    it('should pass a frozen copy of the config', () => {
      const config = getConfig();
      const context = createPdfLayoutContext(app, config, options, signal);
      expect(context.config).to.deep.equal(config);
      expect(context.config).to.not.equal(config);
      expect(Object.isFrozen(context.config)).to.be.true;
    });

    it('should return undefined for content disabled in the config', async () => {
      const context = createPdfLayoutContext(
        app,
        getConfig({
          printLogo: false,
          printMapInfo: false,
          printLinkToMap: false,
          printCopyright: false,
        }),
        options,
        signal,
      );
      expect(await context.getLogo()).to.be.undefined;
      expect(await context.getMapInfo()).to.be.undefined;
      expect(await context.getMapLink()).to.be.undefined;
      expect(context.getCopyright()).to.be.undefined;
      expect(context.getContact()).to.be.undefined;
      expect(context.getLegend()).to.be.undefined;
    });

    it('should format configured contact details', () => {
      const context = createPdfLayoutContext(
        app,
        getConfig({ contactDetails: { name: 'Company', mail: 'a@b.c' } }),
        options,
        signal,
      );
      const contact = context.getContact();
      expect(contact?.text).to.have.length(2);
      expect(contact?.text[0]).to.equal('Company');
    });

    it('should return undefined for contact details with empty values only', () => {
      const context = createPdfLayoutContext(
        app,
        getConfig({
          contactDetails: { name: null, mail: '' } as unknown as Record<
            string,
            string
          >,
        }),
        options,
        signal,
      );
      expect(context.getContact()).to.be.undefined;
    });

    it('should not leave listeners attached when getting the copyright', () => {
      const context = createPdfLayoutContext(
        app,
        getConfig({ printCopyright: true }),
        options,
        signal,
      );
      const before = app.maps.mapActivated.numberOfListeners;
      context.getCopyright();
      context.getCopyright();
      expect(app.maps.mapActivated.numberOfListeners).to.equal(before);
    });

    it('should pass the signal', () => {
      const context = createPdfLayoutContext(app, getConfig(), options, signal);
      expect(context.signal).to.equal(signal);
    });

    it('should reject renderMap without rendering once the request is aborted', async () => {
      const context = createPdfLayoutContext(app, getConfig(), options, signal);
      controller.abort();
      await expect(context.renderMap(100)).rejects.toMatchObject({
        name: 'AbortError',
      });
      expect(renderMock).not.toHaveBeenCalled();
    });

    it('should not render if the request is aborted while waiting in the render queue', async () => {
      let resolveBlocking!: (canvas: HTMLCanvasElement) => void;
      renderMock.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveBlocking = resolve;
        }),
      );
      // a render of another request, still running
      const blocking = renderMapCanvas(app, 100);
      const context = createPdfLayoutContext(app, getConfig(), options, signal);
      const rendered = context.renderMap(100);
      // without the queue, the render would have started by now
      await flush();
      expect(renderMock).toHaveBeenCalledOnce();

      controller.abort();
      // rejects right away, without waiting for the previous render
      await expect(rendered).rejects.toMatchObject({ name: 'AbortError' });
      resolveBlocking(document.createElement('canvas'));
      await blocking;
      await flush();
      expect(renderMock).toHaveBeenCalledOnce();
    });

    it('should reject renderMap if the request is aborted while rendering', async () => {
      let resolveRender!: (canvas: HTMLCanvasElement) => void;
      renderMock.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRender = resolve;
        }),
      );
      const context = createPdfLayoutContext(app, getConfig(), options, signal);
      const rendered = context.renderMap(100);
      await flush();
      expect(renderMock).toHaveBeenCalledOnce();

      controller.abort();
      // rejects right away, the render finishes in the background
      await expect(rendered).rejects.toMatchObject({ name: 'AbortError' });
      resolveRender(document.createElement('canvas'));
    });
  });
});
