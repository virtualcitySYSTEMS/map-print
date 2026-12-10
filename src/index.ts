import type { PluginConfigEditor, VcsPlugin, VcsUiApp } from '@vcmap/ui';
import { ButtonLocation, createToggleAction, WindowSlot } from '@vcmap/ui';
import deepEqual from 'fast-deep-equal';
import PdfWindow, { pdfWindowId } from './pdf/pdfWindow.vue';
import ScreenshotWindow, {
  screenshotWindowId,
} from './screenshot/screenshotWindow.vue';
import type { PrintConfig, PrintState } from './common/configManager.js';
import { getConfigAndState, validate } from './common/configManager.js';
import getDefaultOptions from './defaultOptions.js';
import PrintConfigEditor from './PrintConfigEditor.vue';
import { name, version, mapVersion } from '../package.json';

export type PrintPlugin = VcsPlugin<PrintConfig, PrintState> & {
  readonly config: Required<PrintConfig>;
  readonly state: PrintState;
};

export default function plugin(options: PrintConfig): PrintPlugin {
  let app: VcsUiApp | undefined;
  let config: Required<PrintConfig>;
  let state: PrintState;
  let destroy = (): void => {};
  return {
    get name(): string {
      return name;
    },
    get version(): string {
      return version;
    },
    get mapVersion(): string {
      return mapVersion;
    },
    get config(): Required<PrintConfig> {
      return config;
    },
    get state(): PrintState {
      return state;
    },
    initialize(vcsUiApp: VcsUiApp): Promise<void> {
      app = vcsUiApp;
      validate(options);
      ({ config, state } = getConfigAndState(options, getDefaultOptions()));
      return Promise.resolve();
    },
    onVcsAppMounted(vcsUiApp: VcsUiApp): void {
      const { action: pdfAction, destroy: pdfDestroy } = createToggleAction(
        {
          name: 'print.pdf.header',
          icon: '$vcsPdf',
          title: 'print.pdf.tooltip',
        },
        {
          id: pdfWindowId,
          component: PdfWindow,
          slot: WindowSlot.DYNAMIC_RIGHT,
          state: {
            headerTitle: 'print.pdf.header',
            headerIcon: '$vcsPdf',
            infoUrlCallback: vcsUiApp.getHelpUrlCallback(
              '/components/genericFunctions.html#id_viewShare',
            ),
            styles: { width: '280px', height: 'auto' },
          },
        },
        vcsUiApp.windowManager,
        name,
      );
      vcsUiApp.navbarManager.add(
        { id: pdfWindowId, action: pdfAction },
        name,
        ButtonLocation.SHARE,
        { mobile: true, desktop: true, tablet: true },
      );
      const { action: screenshotAction, destroy: screenshotDestroy } =
        createToggleAction(
          {
            name: 'print.image.header',
            icon: '$vcsScreenshot',
            title: 'print.image.tooltip',
          },
          {
            id: screenshotWindowId,
            component: ScreenshotWindow,
            slot: WindowSlot.DYNAMIC_RIGHT,
            state: {
              headerTitle: 'print.image.header',
              headerIcon: '$vcsScreenshot',
              infoUrlCallback: vcsUiApp.getHelpUrlCallback(
                '/components/genericFunctions.html#id_viewShare',
              ),
              styles: { width: '280px', height: 'auto' },
            },
          },
          vcsUiApp.windowManager,
          name,
        );
      vcsUiApp.navbarManager.add(
        { id: screenshotWindowId, action: screenshotAction },
        name,
        ButtonLocation.SHARE,
        { mobile: true, desktop: true, tablet: true },
      );
      destroy = (): void => {
        pdfDestroy();
        screenshotDestroy();
      };
    },
    getDefaultOptions,
    toJSON(): PrintConfig {
      const defaultOptions = getDefaultOptions();
      const serial: PrintConfig = {};

      (Object.keys(options) as Array<keyof PrintConfig>).forEach((key) => {
        if (!deepEqual(this.config[key], defaultOptions[key])) {
          serial[key] = structuredClone(this.config[key]);
        }
      });
      return serial;
    },
    getConfigEditors(): PluginConfigEditor<object>[] {
      return [
        {
          component: PrintConfigEditor,
          title: 'print.editorTitle',
          infoUrlCallback: app?.getHelpUrlCallback(
            '/components/plugins/printToolConfig.html',
            'app-configurator',
          ),
        },
      ];
    },
    i18n: {
      de: {
        print: {
          editorTitle: 'Druck-Editor',
          pdf: {
            tooltip: 'PDF der aktuellen Ansicht erstellen',
            header: 'PDF erstellen',
            format: 'Papierformat',
            resolution: 'Auflösung',
            portrait: 'Hochformat',
            landscape: 'Querformat',
            printLegend: 'Legende einbeziehen',
            printFeatureInfo: 'Informationsfenster einbeziehen',
            titlePlaceholder: 'Titel',
            descriptionPlaceholder: 'Beschreibung (mehrzeilig möglich)',
            mapLinkText: 'Link zur Karte',
            createButton: 'Erstellen',
            content: {
              contact: {
                header: 'Kontakt',
                mail: 'E-Mail',
                phone: 'Tel.',
                fax: 'Fax',
              },
              mapInfo: 'Karteninformation',
              obliqueImageName: 'Schrägluftbild',
              centerCoordinate: 'Mittelpunkt',
              cameraCoordinate: 'Aufnahmepunkt',
            },
            iframeNotSupported:
              'Aufgrund technischer Beschränkungen können Legendenelemente des Typs Iframe nicht gedruckt werden.',
            layoutProviderMissing:
              'Das PDF-Layout-Plugin "{provider}" ist nicht geladen. Das Standard-Layout wird verwendet.',
            layoutProviderIncompatible:
              'Das PDF-Layout-Plugin "{provider}" unterstützt die PDF-Layout-API {range}, das Druck-Plugin stellt Version {version} bereit. Das Standard-Layout wird verwendet.',
            layoutProviderInvalid:
              'Das PDF-Layout-Plugin "{provider}" implementiert createPdf nicht. Das Standard-Layout wird verwendet.',
            layoutProviderInvalidResult:
              'Das PDF-Layout-Plugin "{provider}" hat ein ungültiges Ergebnis zurückgegeben. Es wurde kein PDF erstellt.',
          },
          image: {
            tooltip: 'Bilddatei (JPG) der aktuellen Ansicht erstellen',
            header: 'Bild erstellen',
            resolution: 'Auflösung',
            createButton: 'Erstellen',
            failed:
              'Das Bild konnte nicht erstellt werden. Bitte wählen Sie eine kleinere Auflösung.',
          },
          editor: {
            format: 'Papierformat',
            sameFormatAsMap: 'Gleich wie Karte',
            formatList: 'Verfügbare Papierformate',
            formatDefault: 'Standard Papierformat',
            ppiList: 'Verfügbare Auflösungen (PPI)',
            ppiDefault: 'Standard Auflösung',
            orientationOptions: 'Verfügbare Orientierungen',
            orientationDefault: 'Standard Orientierung',
            orientation: {
              title: 'Orientierung',
              portrait: 'Hochformat',
              landscape: 'Querformat',
              both: 'Hochformat & Querformat',
              sameAsMap: 'Gleich wie Karte',
            },
            allowTitle: 'Eingabefeld Titel anzeigen',
            allowDescription: 'Eingabefeld Beschreibung anzeigen',
            printLogo: 'Logo drucken',
            printMapInfo: 'Karteninformation drucken',
            printObliqueName: 'Schrägluftbild drucken',
            printLinkToMap: 'Link zur Karte drucken',
            printCoordinates: 'Mittelpunkt/Aufnahmepunkt drucken',
            printContactDetails: 'Kontaktinformationen drucken',
            printCopyright: 'Copyright drucken',
            printFeatureInfo: 'Drucken von FeatureInfo erlauben',
            printLegend: 'Drucken von Legenden erlauben',
            contactDetails: {
              department: 'Abteilung',
              name: 'Name',
              streetAddress: 'Straße und Hausnummer',
              zipAndCity: 'Postleitzahl',
              country: 'Land',
              mail: 'E-Mail Adresse',
              phone: 'Telefon Nummer',
              fax: 'Fax Nummer',
            },
            resolutionList: 'Verfügbare Auflösungen (px)',
            resolutionDefault: 'Standard Auflösung',
            pdfLayoutProvider: 'Plugin für eigenes PDF-Layout',
            pdfLayoutProviderHint:
              'Plugin, das die PDF-Erstellung übernimmt. Aufgeführt sind die geladenen Plugins, die pdfLayoutApi angeben. Nicht kompatible Plugins können nicht ausgewählt werden.',
            pdfLayoutDefault: 'Standard-Layout',
            pdfLayoutProviderIncompatible:
              'Nicht kompatibel: unterstützt PDF-Layout-API {range}, nicht {version}',
            pdfLayoutProviderInvalid: 'Implementiert createPdf nicht',
            pdfLayoutProviderMissing: 'Nicht geladen',
          },
        },
      },
      en: {
        print: {
          editorTitle: 'Print Editor',
          pdf: {
            tooltip: 'Create PDF of current view',
            header: 'Create PDF',
            format: 'Paper size',
            resolution: 'Resolution',
            portrait: 'Portrait',
            landscape: 'Landscape',
            printLegend: 'Include legend',
            printFeatureInfo: 'Include information window',
            titlePlaceholder: 'Title',
            descriptionPlaceholder: 'Description (multiline possible)',
            mapLinkText: 'Link to map',
            createButton: 'Create',
            content: {
              contact: {
                header: 'Contact',
                mail: 'Email',
                phone: 'Phone',
                fax: 'Fax',
              },
              mapInfo: 'Map information',
              obliqueImageName: 'Oblique image',
              centerCoordinate: 'Center',
              cameraCoordinate: 'Capture point',
            },
            iframeNotSupported:
              'Due to technical limitations, legend items of type Iframe cannot be printed.',
            layoutProviderMissing:
              'The PDF layout plugin "{provider}" is not loaded. The default layout is used.',
            layoutProviderIncompatible:
              'The PDF layout plugin "{provider}" supports PDF layout API {range}, the print plugin provides version {version}. The default layout is used.',
            layoutProviderInvalid:
              'The PDF layout plugin "{provider}" does not implement createPdf. The default layout is used.',
            layoutProviderInvalidResult:
              'The PDF layout plugin "{provider}" returned an invalid result. No PDF was created.',
          },
          image: {
            tooltip: 'Create image file (JPG) of current view',
            header: 'Create JPG',
            resolution: 'Resolution',
            createButton: 'Create',
            failed:
              'The image could not be created. Please choose a lower resolution.',
          },
          editor: {
            format: 'Paper size',
            sameFormatAsMap: 'Same as the map',
            formatList: 'Available paper sizes',
            formatDefault: 'Default paper size',
            ppiList: 'Available resolutions (PPI)',
            ppiDefault: 'Default resolution',
            orientationOptions: 'Available orientations',
            orientationDefault: 'Default orientation',
            orientation: {
              title: 'Orientation',
              portrait: 'Portrait',
              landscape: 'Landscape',
              both: 'Portrait & Landscape',
              sameAsMap: 'Same as the map',
            },
            allowTitle: 'Show title input',
            allowDescription: 'Show description input',
            printLogo: 'Print logo',
            printMapInfo: 'Print map information',
            printObliqueName: 'Print oblique image name',
            printLinkToMap: 'Print link to map',
            printCoordinates: 'Print center/camera coordinates',
            printContactDetails: 'Print contact details',
            printCopyright: 'Print copyright',
            printFeatureInfo: 'Allow FeatureInfo printing',
            printLegend: 'Allow legend printing',
            contactDetails: {
              department: 'Department',
              name: 'Name',
              streetAddress: 'Street and house number',
              zipAndCity: 'ZIP Code',
              country: 'Country',
              mail: 'Email address',
              phone: 'Phone number',
              fax: 'Fax number',
            },
            resolutionList: 'Available resolutions (px)',
            resolutionDefault: 'Default resolution',
            pdfLayoutProvider: 'Custom PDF layout plugin',
            pdfLayoutProviderHint:
              'Plugin that creates the PDF. Lists the loaded plugins declaring pdfLayoutApi. Incompatible plugins cannot be selected.',
            pdfLayoutDefault: 'Default layout',
            pdfLayoutProviderIncompatible:
              'Incompatible: supports PDF layout API {range}, not {version}',
            pdfLayoutProviderInvalid: 'Does not implement createPdf',
            pdfLayoutProviderMissing: 'Not loaded',
          },
        },
      },
    },
    destroy,
  };
}
