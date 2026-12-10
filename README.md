# @vcmap/print

> Part of the [VC Map Project](https://github.com/virtualcitySYSTEMS/map-ui)

## General

The Print plugin enables the user to create images and PDFs from the current view of the map. The main difference to the OS or browser integrated screenshot tool is that the user has impact on the quality of the created image and only specific elements of the map are printed on the image. Furthermore a PDF file with the image and additional information can be created.

In the image/JPEG mode, the user can select a resolution. Each time the window size is changed the resolution adapts accordingly. When pressing the "CREATE"-Button a screenshot of the map is created and downloaded.

In the PDF mode the user can select the page format, the pixels per inch (ppi) and, if configured that way, can add a title and a description. Furthermore it is possible to configure the PDF mode in a way that contact credentials and map information (like coordinates of the current view) are added below the image, each time a PDF is created. When at least one layer with a legend is active and if the plugin configuration enables that, the user can choose to print the legend. If a FeatureInfo window is active and if the plugin configuration enables that, the user can choose to print this window on the PDF.

> **Note**: Chromium based browsers cannot properly create a screenshot of Cesium maps, if the target resolution exceeds a total pixel count of thirty-three million. To avoid this either reduce the resolution or use Mozilla Firefox browser, which can handle larger pixel counts.

## Configuration

To add and configure the plugin add an entry with name @vcmap/print to the map's config plugins section. Below the possible configuration options and their defaults are listed.

### image/JPEG

| key               | type            | default                    | description                                                                                                                                                                                                                                                                                 |
| ----------------- | --------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| resolutionList    | Array\<number\> | `[500,720,1280,1920,3840]` | List of possible resolutions. Each resolution consists of only one value. This is always the longest side of the image. Thus, if the width of the map is bigger than the height, the width is the selected value of the resolution list and the height is calculated from the aspect ratio. |
| resolutionDefault | number          | `1280`                     | The default resolution. Needs to be a value of the resolutionList.                                                                                                                                                                                                                          |

### PDF

| key                | type                                                                                                                                                | default                                     | description                                                                                                                                                                                                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| formatList         | Array\<string\>                                                                                                                                     | `["A5","A4","A3","A2"]`                     | The possible standard page sizes. Supported are "A5", "A4", "A3", "A2".                                                                                                                                                                                                                      |
| formatDefault      | string                                                                                                                                              | `"A4"`                                      | The default page size. Needs to be a value of the formatList.                                                                                                                                                                                                                                |
| ppiList            | Array\<number\>                                                                                                                                     | `[75,150,300,450,600]`                      | List of possible values for pixels per inch (ppi) of the PDF. This value has impact on the resolution of the screenshot that is printed on the PDF.                                                                                                                                          |
| ppiDefault         | number                                                                                                                                              | `300`                                       | The default ppi. Needs to be a value of the ppiList.                                                                                                                                                                                                                                         |
| orientationOptions | string                                                                                                                                              | `"both"`                                    | The possible orientation options. "both" means the user can choose either landscape or portrait. If portrait or landscape is used, this user cannot choose and the key orientationDefault is ignored.                                                                                        |
| orientationDefault | string                                                                                                                                              | `"portrait"`                                | The default orientation. Only necessary if orientationOptions is "both", otherwise ignored.                                                                                                                                                                                                  |
| allowTitle         | boolean                                                                                                                                             | `true`                                      | Whether the user can add a title.                                                                                                                                                                                                                                                            |
| allowDescription   | boolean                                                                                                                                             | `true`                                      | Whether the user can add a description.                                                                                                                                                                                                                                                      |
| printLogo          | boolean                                                                                                                                             | `true`                                      | Whether the map logo is printed on the PDF.                                                                                                                                                                                                                                                  |
| printMapInfo       | boolean                                                                                                                                             | `true`                                      | Whether information about the map is printed on the PDF. Map information can be set using the four following options.                                                                                                                                                                        |
| printObliqueName   | boolean                                                                                                                                             | `true`                                      | Whether oblique image name should be printed on PDF. Will be part of MapInfo.                                                                                                                                                                                                                |
| printLinkToMap     | boolean                                                                                                                                             | `true`                                      | Whether the link to the map should be printed on the PDF. Will be part of MapInfo.                                                                                                                                                                                                           |
| printCoordinates   | boolean                                                                                                                                             | `true`                                      | Whether coordinates should be printed on PDF. Will be part of MapInfo.                                                                                                                                                                                                                       |
| coordinatesProj    | ProjectionOptions                                                                                                                                   | `{ type: 'Projection', epsg: 'EPSG:4326' }` | The projection to be used for the coordinates.                                                                                                                                                                                                                                               |
| contactDetails     | ` {department?: string; name?: string; streetAddress?: string; zipAndCity?: string; country?: string; mail?: string; phone?: string; fax?: string}` | `undefined`                                 | The contact details to be added to the PDF.                                                                                                                                                                                                                                                  |
| printCopyright     | boolean                                                                                                                                             | `true`                                      | Whether copyright information is printed on the PDF.                                                                                                                                                                                                                                         |
| printFeatureInfo   | boolean                                                                                                                                             | `true`                                      | Whether the user can choose to print the active FeatureInfo window on the PDF.                                                                                                                                                                                                               |
| printLegend        | boolean                                                                                                                                             | `true`                                      | Whether legends are printed on the PDF. When enabled, a new page is added to the PDF for each layer with a legend.                                                                                                                                                                           |
| legendOrientation  | string                                                                                                                                              | `sameAsMap`                                 | The orientation to use to print the legends. Supported are "sameAsMap", "portrait", "landscape".                                                                                                                                                                                             |
| legendFormat       | string                                                                                                                                              | `sameAsMap`                                 | The page size of legend. Supported are "sameAsMap", "A5", "A4", "A3", "A2".                                                                                                                                                                                                                  |
| pdfLayoutProvider  | string                                                                                                                                              | `""`                                        | Name of a plugin providing a custom PDF layout. See [Custom PDF layouts](#custom-pdf-layouts). If empty, or if the plugin is not loaded or does not support the [API version](#pdf-layout-api-versions), the default layout is used. The default layout is also used on phone-width screens. |

> **Note**: The page format specific styling of the PDF can not be modified by the map config file or by the user. If changes are necessary these have to be applied in [source code](#format-specific-styling) (./src/pdf/styles.ts), or a [custom PDF layout](#custom-pdf-layouts) can be provided by another plugin.

## Custom PDF layouts

Another plugin can take over the creation of the PDF, for example to print a company-specific layout. The PDF window of the print plugin stays the same (format, resolution, orientation, title, description, legend and FeatureInfo options). When the user clicks "Create", the print plugin calls the provider plugin instead of using the default layout and downloads the PDF it returns.

1. Implement `createPdf(context)` on your plugin object and declare the supported [API versions](#pdf-layout-api-versions) in `pdfLayoutApi`, following the [interface](#pdf-layout-interface) below:

   ```ts
   export default function plugin(): VcsPlugin<object, object> &
     PdfLayoutProvider {
     return {
       name: '@customer/pdf-layout',
       version: '1.0.0',
       pdfLayoutApi: '^1.0.0',
       async createPdf(
         context: PdfLayoutContext,
       ): Promise<PdfLayoutResult | null> {
         // e.g. open a window and wait for user input; resolve null to cancel.
         // Close it when the request is aborted, e.g. because the PDF window was closed:
         // context.signal.addEventListener('abort', closeMyWindow, { once: true });
         const canvas = await context.renderMap(widthInPixels);
         // ...build the PDF, e.g. with jsPDF
         return { blob, fileName: 'plan.pdf' };
       },
     };
   }
   ```

2. Reference the plugin in the print plugin config: `"pdfLayoutProvider": "@customer/pdf-layout"`. In the config editor, select it under "Custom PDF layout plugin": it lists the loaded plugins declaring `pdfLayoutApi`, and those not supporting the API version of the print plugin, or not implementing `createPdf`, are shown but cannot be selected.

The provider plugin does not depend on `@vcmap/print`: the print plugin does not export any types or code for it. Everything needed at runtime is passed in the `context`.

### PDF layout interface

Copy these type definitions into your plugin. They describe the contract between the print plugin and the provider plugin:

```ts
import type { LegendItem, VcsUiApp } from '@vcmap/ui';

/** The selections the user made in the PDF window when clicking "Create". */
type PdfLayoutOptions = {
  /** The selected paper format. */
  format: 'A2' | 'A3' | 'A4' | 'A5';
  /** The selected page orientation. */
  orientation: 'landscape' | 'portrait';
  /** The selected resolution in pixels per inch. */
  ppi: number;
  /** The title entered by the user. Empty if allowTitle is false. */
  title: string;
  /** The description entered by the user. Empty if allowDescription is false. */
  description: string;
  /** Whether the legend should be printed (allowed by config, available and checked by the user). */
  printLegend: boolean;
  /** Whether the FeatureInfo window should be printed (allowed by config, open and checked by the user). */
  printFeatureInfo: boolean;
};

/** A block of text with a header, e.g. the contact details. */
type TextWithHeader = {
  header: string;
  /** One entry per line. */
  text: string[];
};

/** The legends of the active layers, one entry per layer. */
type PrintableLegendItems = Array<{
  title: string;
  legends: LegendItem[];
}>;

/** Everything a custom layout needs to create a PDF. */
type PdfLayoutContext = {
  /** The version of the PDF layout API implemented by the print plugin. */
  apiVersion: `1.${number}.${number}`;
  app: VcsUiApp;
  /**
   * The print plugin config with the defaults applied. The keys are the ones of the
   * configuration table above.
   */
  config: Readonly<Record<string, unknown>>;
  /** A snapshot of the selections in the PDF window. */
  options: Readonly<PdfLayoutOptions>;
  /**
   * Aborted when the request is over before createPdf settled: the PDF window was closed or
   * replaced, or the print plugin was removed. See "Request lifecycle".
   */
  signal: AbortSignal;
  /**
   * Renders the active map at the given width in pixels. The height follows getMapAspectRatio().
   * Active overlays (swipe tool, FeatureInfo window if selected) are included.
   * Rejects with signal.reason if the request has been aborted.
   */
  renderMap(widthPx: number): Promise<HTMLCanvasElement>;
  /** Width / height of the active map, which is also the aspect ratio of renderMap's canvas. */
  getMapAspectRatio(): number;
  /** The map logo. undefined if printLogo is false or the logo cannot be loaded. */
  getLogo(): Promise<HTMLImageElement | undefined>;
  /** The configured contact details. undefined if none are configured. */
  getContact(): TextWithHeader | undefined;
  /** Information about the map (oblique image, coordinates). undefined if printMapInfo is false or there is nothing to print. */
  getMapInfo(): Promise<TextWithHeader | undefined>;
  /** Link to the current map state. undefined if printLinkToMap is false. */
  getMapLink(): Promise<string | undefined>;
  /** The copyright of all active layers. undefined if printCopyright is false. */
  getCopyright(): string | undefined;
  /** The printable legend items. undefined if the legend should not be printed or is empty. */
  getLegend(): PrintableLegendItems | undefined;
};

/** The PDF created by the provider. */
type PdfLayoutResult = {
  blob: Blob;
  /** The name of the downloaded file. Defaults to "map.pdf". */
  fileName?: string;
};

/** Has to be implemented by the plugin referenced in the pdfLayoutProvider option. */
type PdfLayoutProvider = {
  /**
   * Semver range of the supported PDF layout API versions, e.g. "^1.0.0".
   * The provider is only used if the API version of the print plugin satisfies it.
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
```

Summary of the `context` members:

| member                | description                                                                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiVersion`          | The [PDF layout API version](#pdf-layout-api-versions) implemented by the print plugin, e.g. `"1.0.0"`.                                                    |
| `app`                 | The VcsUiApp.                                                                                                                                              |
| `config`              | The print plugin config, see [PDF configuration](#pdf).                                                                                                    |
| `options`             | The selections in the PDF window: `format`, `orientation`, `ppi`, `title`, `description`, `printLegend`, `printFeatureInfo`.                               |
| `signal`              | Aborted when the request is over, see [Request lifecycle](#request-lifecycle).                                                                             |
| `renderMap(widthPx)`  | Renders the map with the given width in pixels, including the swipe tool and the FeatureInfo window if selected. The height follows `getMapAspectRatio()`. |
| `getMapAspectRatio()` | Width / height of the map. Fit the map into your layout using this ratio.                                                                                  |
| `getLogo()`           | The map logo as image.                                                                                                                                     |
| `getContact()`        | The configured contact details.                                                                                                                            |
| `getMapInfo()`        | Information about the map (oblique image, coordinates).                                                                                                    |
| `getMapLink()`        | A link to the current map state.                                                                                                                           |
| `getCopyright()`      | The copyright of all active layers.                                                                                                                        |
| `getLegend()`         | The printable legend items.                                                                                                                                |

The getters return `undefined` if the corresponding content is disabled in the print plugin config (e.g. `getLogo()` if `printLogo` is `false`).

Notes:

- Call `renderMap` after any user interaction, so the PDF shows the map as it is when the PDF is created.
- If your plugin opens a window, use `WindowSlot.DETACHED`. A window in the `DYNAMIC_RIGHT` slot replaces the print window.
- While `createPdf` is pending, the PDF window is locked. Always settle the promise, e.g. resolve with `null` when the user closes your window.
- Map renders are run one after the other by the print plugin (`renderMap`, the default layout and the JPG export). Settling `createPdf` while a `renderMap` call is still running is safe: the next render waits for it, but it finishes in the background.
- Errors thrown by `createPdf` are shown to the user as a notification.
- Resolve `createPdf` with `{ blob }` (optionally with `fileName`) or `null`. Anything else, e.g. the `Blob` itself or `undefined`, is logged and shown to the user as an error. A `fileName` that is not a non-empty string is replaced by `map.pdf`.
- If the configured plugin is not loaded, does not support the API version of the print plugin, or does not implement `createPdf`, the default layout is used and the user is notified.
- On phone-width screens (Vuetify breakpoint `xs`, below 600 px), only one window can be open at a time, so a window opened by the provider would replace the PDF window and end the request. The default layout is always used there.

### Request lifecycle

A request starts when the print plugin calls `createPdf` and ends when the returned promise settles or `context.signal` is aborted, whichever happens first. A request lives as long as the PDF window that started it: the print plugin aborts the signal when the PDF window is closed, replaced by another window in its slot (e.g. the image window), or removed with the print plugin (e.g. when the print plugin is removed or its config is applied in the config editor).

After abort, the print plugin:

- ignores the result of `createPdf`: nothing is downloaded and errors are not shown;
- rejects `renderMap` with `signal.reason` (an `AbortError`), also for renders waiting for a previous render or still rendering.

A provider has to:

- close any UI it opened and settle the promise of `createPdf` on abort. Resolving with `null` is enough, since the result is ignored;
- not call `renderMap` after abort;
- check `signal.aborted` before opening UI after an `await`: the signal may have been aborted meanwhile, and its `abort` event is not fired again.

### PDF layout API versions

The interface above is versioned independently of the print plugin, following semver:

- **major**: breaking change, e.g. a member of the context removed or changed;
- **minor**: something added, e.g. a new getter in the context;
- **patch**: fixes of the interface documentation.

A provider declares the versions it supports as a semver range in `pdfLayoutApi`. The print plugin only calls it if its API version satisfies the range; otherwise the default layout is used and the user is notified. A provider without `pdfLayoutApi` is not used.

To support several major versions, declare a range like `"^1.0.0 || ^2.0.0"` and choose the code path by `context.apiVersion`:

```ts
createPdf(context) {
  return context.apiVersion.startsWith('2.') ? createPdfV2(context) : createPdfV1(context);
}
```

To use something added in a minor version, declare that version as minimum (e.g. `"^1.1.0"`), or check that the member exists in the context.

| API version | print plugin | changes           |
| ----------- | ------------ | ----------------- |
| 1.0.0       | 4.1.0        | initial interface |

## Development notes

### Unlock new PDF page formats

For unlocking new page formats the following steps are required:

1. Extend the allowed format types in the jsdoc at the constructor of PDFCreator and the PrintConfig typedef in src/common/configManager.ts.
2. Remove comment characters in src/pdf/standardPageSizes.ts if necessary
3. (optional) add [format specific styling](#format-specific-styling) to 'src/pdf/styles.ts'.
4. Add the new format to README documentation.

### Format specific styling

In order to change the styling of a specific page size/format, a new key has to be added to the 'pageStyle' object in `./src/pdf/styles.ts`. The key must be the name of the format (e.g. `A6: {}`). Only the relevant keys need to be changed. These will override the keys of the default styling for this specific format.
