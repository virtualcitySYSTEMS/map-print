import { getPluginAssetUrl } from '@vcmap/ui';
import {
  LegendOrientationOptions,
  OrientationOptions,
} from '../common/orientationOptions.js';
import PDFCreator from './pdfCreator.js';
import type {
  PdfLayoutContext,
  PdfLayoutProvider,
  PdfLayoutResult,
} from './pdfLayout.js';
import { PDF_LAYOUT_API_VERSION } from './pdfLayout.js';
import { name } from '../../package.json';

function getLegend(
  context: PdfLayoutContext,
): Parameters<PDFCreator['setup']>[0]['legend'] {
  const items = context.getLegend();
  if (!items?.length) {
    return undefined;
  }
  const { config, options } = context;
  const format =
    !config.legendFormat || config.legendFormat === 'sameAsMap'
      ? options.format
      : config.legendFormat;

  let orientation:
    | LegendOrientationOptions.LANDSCAPE
    | LegendOrientationOptions.PORTRAIT;
  if (
    config.legendOrientation &&
    config.legendOrientation !== LegendOrientationOptions.SAME_AS_MAP
  ) {
    orientation = config.legendOrientation;
  } else if (options.orientation === OrientationOptions.PORTRAIT) {
    orientation = LegendOrientationOptions.PORTRAIT;
  } else {
    orientation = LegendOrientationOptions.LANDSCAPE;
  }
  return { items, config: { format, orientation } };
}

/** The default layout of the print plugin, used if no custom PdfLayoutProvider is configured. */
const defaultPdfLayoutProvider: PdfLayoutProvider = {
  pdfLayoutApi: PDF_LAYOUT_API_VERSION,
  async createPdf(context: PdfLayoutContext): Promise<PdfLayoutResult> {
    const { app, options } = context;
    const [logo, mapInfo, mapLink] = await Promise.all([
      context.getLogo(),
      context.getMapInfo(),
      context.getMapLink(),
    ]);

    const fonts = {
      name: 'RobotoSlab',
      regular: getPluginAssetUrl(
        app,
        name,
        'plugin-assets/fonts/RobotoSlab-Regular.ttf',
      )!,
      bold: getPluginAssetUrl(
        app,
        name,
        'plugin-assets/fonts/RobotoSlab-Bold.ttf',
      )!,
    };

    const pdfCreator = new PDFCreator();
    await pdfCreator.setup({
      orientation: options.orientation,
      format: options.format,
      title: options.title,
      logo,
      imgRatio: context.getMapAspectRatio(),
      description: options.description,
      contact: context.getContact(),
      mapInfo,
      mapLink,
      copyright: context.getCopyright(),
      legend: getLegend(context),
      fonts,
    });

    const width = pdfCreator.imgPlacement!.size.width * options.ppi;
    const canvas = await context.renderMap(width);
    const blob = await pdfCreator.create(canvas, (s) => app.vueI18n.t(s));
    return { blob, fileName: 'map.pdf' };
  },
};

export default defaultPdfLayoutProvider;
