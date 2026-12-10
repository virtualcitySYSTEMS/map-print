import type { VcsUiApp } from '@vcmap/ui';
import { getLegendEntries, NotificationType } from '@vcmap/ui';
import { getLogger } from '@vcsuite/logger';
import { satisfies } from 'semver';
import type { PrintConfig } from '../common/configManager.js';
import type { OrientationOptions } from '../common/orientationOptions.js';
import { getMapElement, getMapSize } from '../common/util.js';
import { renderMapCanvas } from '../screenshot/shootScreenAndHandle.js';
import type { PrintableLegendItems, TextWithHeader } from './pdfCreator.js';
import {
  formatContactInfo,
  getCopyright,
  getElementCanvas,
  getLogo,
  getMapInfo,
  getMapLink,
  getSwipeToolCanvas,
  parseLegend,
} from './pdfHelper.js';
import type standardPageSizes from './standardPageSizes.js';
import { name } from '../../package.json';

/**
 * Version of the PDF layout interface (PdfLayoutOptions, PdfLayoutContext, PdfLayoutResult,
 * PdfLayoutProvider), independent of the version of the print plugin. Passed to providers as
 * context.apiVersion and checked against their pdfLayoutApi range.
 * Update the version history in the README ("PDF layout API versions") when changing it.
 */
export const PDF_LAYOUT_API_VERSION = '1.0.0';

/** The selections the user made in the PDF window when clicking "Create". */
export type PdfLayoutOptions = {
  /** The selected paper format, e.g. "A4". */
  format: keyof typeof standardPageSizes;
  /** The selected page orientation. */
  orientation: OrientationOptions.LANDSCAPE | OrientationOptions.PORTRAIT;
  /** The selected resolution in pixels per inch. */
  ppi: number;
  /** The title entered by the user. Empty if titles are disabled by config. */
  title: string;
  /** The description entered by the user. Empty if descriptions are disabled by config. */
  description: string;
  /** Whether the legend should be printed (allowed by config, available and checked by the user). */
  printLegend: boolean;
  /** Whether the FeatureInfo window should be printed (allowed by config, open and checked by the user). */
  printFeatureInfo: boolean;
};

/**
 * Everything a custom layout needs to create a PDF. Passed to PdfLayoutProvider.createPdf.
 * The getters respect the print plugin configuration: they return undefined if the
 * corresponding content is disabled in the config (e.g. getLogo() if printLogo is false).
 */
export type PdfLayoutContext = {
  /** The version of the PDF layout interface implemented by this print plugin, e.g. "1.0.0". */
  apiVersion: string;
  app: VcsUiApp;
  /** The configuration of the print plugin. */
  config: Readonly<Required<PrintConfig>>;
  /** A snapshot of the selections in the PDF window. */
  options: Readonly<PdfLayoutOptions>;
  /**
   * Aborted when the request is over before createPdf settled: the PDF window was closed or
   * replaced, or the print plugin was removed. After that, the result of createPdf is ignored and
   * renderMap rejects with signal.reason. Providers close their UI and settle createPdf on abort.
   */
  signal: AbortSignal;
  /**
   * Renders the active map at the given width in pixels. The height follows the aspect ratio of the map
   * (see getMapAspectRatio). Active overlays (swipe tool, FeatureInfo window if selected) are included.
   * Call it once the final map frame size is known, i.e. after any user interaction.
   * Rejects with signal.reason if the request has been aborted, also while waiting for a previous
   * render or while rendering.
   */
  renderMap(widthPx: number): Promise<HTMLCanvasElement>;
  /** Aspect ratio (width / height) of the active map, which is also the aspect ratio of renderMap's canvas. */
  getMapAspectRatio(): number;
  /** The map logo. undefined if printLogo is disabled or the logo cannot be loaded. */
  getLogo(): Promise<HTMLImageElement | undefined>;
  /** The configured contact details. undefined if none are configured. */
  getContact(): TextWithHeader | undefined;
  /** Information about the map (oblique image, coordinates). undefined if printMapInfo is disabled or there is nothing to print. */
  getMapInfo(): Promise<TextWithHeader | undefined>;
  /** Link to the current map state. undefined if printLinkToMap is disabled. */
  getMapLink(): Promise<string | undefined>;
  /** The copyright of all active layers. undefined if printCopyright is disabled. */
  getCopyright(): string | undefined;
  /** The printable legend items. undefined if the legend should not be printed or is empty. */
  getLegend(): PrintableLegendItems | undefined;
};

/** The result of a PdfLayoutProvider. */
export type PdfLayoutResult = {
  blob: Blob;
  /** The name of the downloaded file. Defaults to "map.pdf". */
  fileName?: string;
};

/**
 * Interface a plugin has to implement to provide a custom PDF layout. The plugin is referenced
 * by its name in the `pdfLayoutProvider` option of the print plugin config.
 *
 * These types are not exported by the plugin: provider plugins declare them themselves, as
 * documented in the README ("PDF layout interface"). Keep the README in sync when changing
 * PdfLayoutOptions, PdfLayoutContext, PdfLayoutResult or PdfLayoutProvider.
 */
export type PdfLayoutProvider = {
  /**
   * Semver range of the PDF layout API versions the provider supports, e.g. "^1.0.0" or
   * "^1.0.0 || ^2.0.0". The provider is only used if the API version of the print plugin
   * satisfies it; otherwise the default layout is used and the user is notified.
   */
  pdfLayoutApi: string;
  /**
   * Called when the user clicks "Create" in the PDF window. The returned PDF is downloaded
   * by the print plugin. Resolve with null to cancel without downloading anything.
   * Errors, and results that are neither null nor contain a Blob, are shown to the user as
   * a notification.
   * The request ends when the returned promise settles or context.signal is aborted,
   * whichever happens first.
   */
  createPdf(context: PdfLayoutContext): Promise<PdfLayoutResult | null>;
};

/**
 * Why a plugin cannot be used as PdfLayoutProvider:
 * - incompatible: pdfLayoutApi is missing, not a valid range or not satisfied by PDF_LAYOUT_API_VERSION;
 * - invalid: createPdf is not a function.
 */
export type PdfLayoutProviderIssue = 'incompatible' | 'invalid';

/**
 * Checks whether a plugin can be used as PdfLayoutProvider by this print plugin.
 * @param plugin The plugin.
 * @returns Why the plugin cannot be used, or undefined if it can.
 */
export function checkPdfLayoutProvider(
  plugin: Partial<PdfLayoutProvider>,
): PdfLayoutProviderIssue | undefined {
  const range = plugin.pdfLayoutApi;
  // checked explicitly, because semver treats an empty range as "*". An invalid range is not satisfied.
  if (!range || !satisfies(PDF_LAYOUT_API_VERSION, range)) {
    return 'incompatible';
  }
  if (typeof plugin.createPdf !== 'function') {
    return 'invalid';
  }
  return undefined;
}

/**
 * Gets the plugin configured as PDF layout provider. Notifies the user if it is not loaded or
 * does not support the PDF layout API version of this print plugin.
 * @param app The VcsUiApp.
 * @param providerName The name of the provider plugin, from the print plugin config.
 * @returns The provider or undefined, if none is configured or the configured plugin is not
 * loaded, not compatible or does not implement createPdf.
 */
export function getPdfLayoutProvider(
  app: VcsUiApp,
  providerName: string,
): PdfLayoutProvider | undefined {
  if (!providerName) {
    return undefined;
  }
  const plugin = app.plugins.getByKey(providerName) as
    | Partial<PdfLayoutProvider>
    | undefined;
  if (!plugin) {
    app.notifier.add({
      type: NotificationType.WARNING,
      message: app.vueI18n.t('print.pdf.layoutProviderMissing', {
        provider: providerName,
      }),
    });
    return undefined;
  }
  const issue = checkPdfLayoutProvider(plugin);
  if (issue === 'incompatible') {
    app.notifier.add({
      type: NotificationType.WARNING,
      message: app.vueI18n.t('print.pdf.layoutProviderIncompatible', {
        provider: providerName,
        range: plugin.pdfLayoutApi || '-',
        version: PDF_LAYOUT_API_VERSION,
      }),
    });
    return undefined;
  }
  if (issue === 'invalid') {
    app.notifier.add({
      type: NotificationType.WARNING,
      message: app.vueI18n.t('print.pdf.layoutProviderInvalid', {
        provider: providerName,
      }),
    });
    return undefined;
  }
  return plugin as PdfLayoutProvider;
}

/**
 * Checks the result of PdfLayoutProvider.createPdf, since providers declare the types themselves
 * and nothing checks them at compile time. An invalid fileName is replaced by "map.pdf".
 * @param app The VcsUiApp.
 * @param providerName The name of the provider, used in messages.
 * @param result The value createPdf resolved with.
 * @returns The PDF and its file name, or null if the provider cancelled.
 * @throws A translated error, if the result is neither null nor contains a Blob.
 */
export function checkPdfLayoutResult(
  app: VcsUiApp,
  providerName: string,
  result: unknown,
): Required<PdfLayoutResult> | null {
  if (result === null) {
    return null;
  }
  const { blob, fileName } = (result ?? {}) as Partial<PdfLayoutResult>;
  if (!(blob instanceof Blob)) {
    getLogger(name).error(
      `Invalid result of PDF layout provider "${providerName}":`,
      result,
    );
    throw new Error(
      app.vueI18n.t('print.pdf.layoutProviderInvalidResult', {
        provider: providerName,
      }),
    );
  }
  if (fileName !== undefined && typeof fileName !== 'string') {
    getLogger(name).warning(
      `Invalid fileName of PDF layout provider "${providerName}", using "map.pdf":`,
      fileName,
    );
  }
  return {
    blob,
    fileName: (typeof fileName === 'string' && fileName) || 'map.pdf',
  };
}

/**
 * The reason an aborted signal rejects with, as an Error.
 * @param signal An aborted signal.
 * @returns signal.reason, an AbortError DOMException unless abort was called with another reason.
 */
function getAbortReason(signal: AbortSignal): Error {
  return signal.reason instanceof Error
    ? signal.reason
    : new DOMException('The request was aborted.', 'AbortError');
}

/**
 * Creates the context passed to a PdfLayoutProvider. Content is computed when requested, so it
 * reflects the map at that time and content a layout does not use is never computed.
 * @param app The VcsUiApp.
 * @param config The print plugin config.
 * @param options The selections in the PDF window.
 * @param signal Aborted when the request is over, see PdfLayoutContext.signal.
 * @returns The context.
 */
export function createPdfLayoutContext(
  app: VcsUiApp,
  config: Required<PrintConfig>,
  options: PdfLayoutOptions,
  signal: AbortSignal,
): PdfLayoutContext {
  // parsing notifies the user about unsupported legend items, so it is done once only.
  let legend: PrintableLegendItems | undefined;

  return {
    apiVersion: PDF_LAYOUT_API_VERSION,
    app,
    // a copy, so a provider cannot change the config of the print plugin
    config: Object.freeze(structuredClone(config)),
    options: Object.freeze({ ...options }),
    signal,
    async renderMap(widthPx): Promise<HTMLCanvasElement> {
      signal.throwIfAborted();
      // the overlays are created in the queued render step, so they match the rendered map
      const rendered = renderMapCanvas(app, Math.round(widthPx), async () => {
        // the request may have been aborted while waiting in the render queue
        signal.throwIfAborted();
        const mapElement = getMapElement(app.maps.activeMap!);
        // created one after the other, like the default layout always did
        return [
          await getSwipeToolCanvas(app, mapElement, options.ppi),
          options.printFeatureInfo && app.featureInfo.windowId
            ? await getElementCanvas(
                `window-component--${app.featureInfo.windowId}`,
                mapElement,
                options.ppi,
              )
            : undefined,
        ];
      });
      // Rejects as soon as the request is aborted, also while waiting for a previous render
      // or while rendering. A render already running finishes in the background.
      return new Promise((resolve, reject) => {
        const onAbort = (): void => {
          reject(getAbortReason(signal));
        };
        signal.addEventListener('abort', onAbort, { once: true });
        rendered
          .then(resolve, reject)
          .finally(() => {
            signal.removeEventListener('abort', onAbort);
          })
          .catch(() => undefined);
      });
    },
    getMapAspectRatio(): number {
      const { width, height } = getMapSize(app.maps.activeMap!);
      return width / height;
    },
    async getLogo(): Promise<HTMLImageElement | undefined> {
      if (!config.printLogo) {
        return undefined;
      }
      return getLogo(app).catch((error: unknown) => {
        getLogger(name).error(`Fetching logo failed: ${String(error)}`);
        return undefined;
      });
    },
    getContact(): TextWithHeader | undefined {
      // keys cleared in the config editor remain with an empty value, so the lines are checked
      const contact = formatContactInfo(app, config.contactDetails ?? {});
      return contact.text.length ? contact : undefined;
    },
    getMapInfo: async () =>
      config.printMapInfo
        ? getMapInfo(
            app,
            config.printObliqueName,
            config.printCoordinates,
            config.coordinatesProj,
          )
        : undefined,
    getMapLink: async () =>
      config.printLinkToMap ? getMapLink(app) : undefined,
    getCopyright: () => (config.printCopyright ? getCopyright(app) : undefined),
    getLegend(): PrintableLegendItems | undefined {
      if (!options.printLegend) {
        return undefined;
      }
      if (!legend) {
        // the legend of the layers active now, even if the PDF window has been closed meanwhile
        const { entries, destroy } = getLegendEntries(app);
        destroy();
        legend = parseLegend(app, entries);
      }
      return legend.length ? legend : undefined;
    },
  };
}
