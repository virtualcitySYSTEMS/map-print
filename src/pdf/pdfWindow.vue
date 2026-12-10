<template>
  <div>
    <v-overlay
      :model-value="running"
      contained
      persistent
      class="d-flex justify-center align-center"
    >
      <v-icon size="x-large" color="primary"> $vcsProgress </v-icon>
    </v-overlay>
    <v-container class="py-0 px-1">
      <v-row no-gutters>
        <v-col>
          <VcsLabel html-for="sizeSelect">
            {{ $t('print.pdf.format') }}
          </VcsLabel>
        </v-col>
        <v-col>
          <VcsSelect
            id="sizeSelect"
            v-model="state.selectedFormat"
            :items="config.formatList"
          />
        </v-col>
      </v-row>
      <v-row no-gutters>
        <v-col>
          <VcsLabel html-for="ppiSelect">
            {{ $t('print.pdf.resolution') }}
          </VcsLabel>
        </v-col>
        <v-col>
          <VcsSelect
            id="ppiSelect"
            v-model="state.selectedPpi"
            :items="
              config.ppiList.map((value: number) => {
                return { value, title: `${value} ppi` };
              })
            "
          />
        </v-col>
      </v-row>
      <v-row v-if="config.orientationOptions === 'both'" no-gutters>
        <VcsRadio
          v-model="state.selectedOrientation"
          mandatory
          inline
          :items="[
            { label: $t('print.pdf.portrait'), value: 'portrait' },
            { label: $t('print.pdf.landscape'), value: 'landscape' },
          ]"
        />
      </v-row>
    </v-container>
    <v-divider />
    <v-container class="py-0 px-1">
      <v-row no-gutters>
        <v-col>
          <VcsTextField
            v-if="config.allowTitle"
            v-model="state.title"
            :placeholder="$t('print.pdf.titlePlaceholder')"
          />
        </v-col>
      </v-row>
      <v-row no-gutters>
        <v-col>
          <VcsTextArea
            v-if="config.allowDescription"
            v-model="state.description"
            :placeholder="$t('print.pdf.descriptionPlaceholder')"
            class="py-1"
            rows="2"
          />
        </v-col>
      </v-row>
      <v-row v-if="enableLegendPrinting" no-gutters>
        <VcsCheckbox
          v-model="printLegend"
          :true-value="true"
          :false-value="false"
          label="print.pdf.printLegend"
        />
      </v-row>
      <v-row v-if="enableFeatureInfoPrinting" no-gutters>
        <VcsCheckbox
          v-model="printFeatureInfo"
          :true-value="true"
          :false-value="false"
          label="print.pdf.printFeatureInfo"
        />
      </v-row>
    </v-container>
    <v-divider />
    <div class="d-flex w-full justify-end px-2 pt-2 pb-1">
      <VcsFormButton variant="filled" @click="createPdf">
        {{ $t('print.pdf.createButton') }}
      </VcsFormButton>
    </div>
  </div>
</template>

<script lang="ts">
  import { computed, defineComponent, inject, onUnmounted, ref } from 'vue';
  import { useDisplay } from 'vuetify';
  import type { VcsUiApp } from '@vcmap/ui';
  import {
    getLegendEntries,
    NotificationType,
    VcsCheckbox,
    VcsFormButton,
    VcsLabel,
    VcsRadio,
    VcsSelect,
    VcsTextArea,
    VcsTextField,
  } from '@vcmap/ui';
  import {
    VCol,
    VDivider,
    VIcon,
    VContainer,
    VOverlay,
    VRow,
  } from 'vuetify/components';
  import type { PrintPlugin } from '../index.js';
  import {
    checkPdfLayoutResult,
    createPdfLayoutContext,
    getPdfLayoutProvider,
  } from './pdfLayout.js';
  import defaultPdfLayoutProvider from './defaultPdfLayout.js';
  import { downloadAndRevokeBlob } from '../screenshot/shootScreenAndHandle.js';
  import { name } from '../../package.json';

  export const pdfWindowId = 'create_pdf_window_id';

  export default defineComponent({
    name: 'PdfWindow',
    components: {
      VcsCheckbox,
      VcsSelect,
      VcsTextField,
      VcsLabel,
      VcsFormButton,
      VcsTextArea,
      VcsRadio,
      VOverlay,
      VIcon,
      VContainer,
      VRow,
      VCol,
      VDivider,
    },
    setup() {
      const app = inject('vcsApp') as VcsUiApp;
      const plugin = app.plugins.getByKey(name) as PrintPlugin;
      const { config, state } = plugin;

      const { entries: legendEntries, destroy } = getLegendEntries(app);
      const enableLegendPrinting = computed(
        () => config.printLegend && !!legendEntries.length,
      );
      const printLegend = ref(true);

      const enableFeatureInfoPrinting = ref(
        config.printFeatureInfo && !!app.featureInfo.selectedFeature,
      );
      const featureInfoListener =
        app.featureInfo.featureChanged.addEventListener(() => {
          enableFeatureInfoPrinting.value =
            config.printFeatureInfo && !!app.featureInfo.selectedFeature;
        });
      const printFeatureInfo = ref(true);

      // State whether calculation is running.
      const running = ref(false);
      // Aborts the running request when the window is closed, see PdfLayoutContext.signal.
      let controller: AbortController | undefined;
      const display = useDisplay();

      /**
       * Creates the PDF using the configured PdfLayoutProvider plugin or the default layout
       * and downloads it. Results and errors of an aborted request are ignored.
       */
      async function createPdf(): Promise<void> {
        running.value = true;
        controller = new AbortController();
        const { signal } = controller;
        try {
          // On phones (xs), only one window can be open: a window opened by a provider would
          // replace this one, which aborts the request. The default layout is used instead.
          const customProvider = display.xs.value
            ? undefined
            : getPdfLayoutProvider(app, config.pdfLayoutProvider);
          const provider = customProvider ?? defaultPdfLayoutProvider;
          const providerName = customProvider ? config.pdfLayoutProvider : name;
          const pdf = await provider.createPdf(
            createPdfLayoutContext(
              app,
              config,
              {
                format: state.selectedFormat,
                orientation: state.selectedOrientation,
                ppi: state.selectedPpi,
                title: config.allowTitle ? state.title : '',
                description: config.allowDescription ? state.description : '',
                printLegend: enableLegendPrinting.value && printLegend.value,
                printFeatureInfo:
                  enableFeatureInfoPrinting.value && printFeatureInfo.value,
              },
              signal,
            ),
          );
          if (signal.aborted) {
            return;
          }
          // throws a translated error for an invalid result, shown below
          const result = checkPdfLayoutResult(app, providerName, pdf);
          if (result) {
            downloadAndRevokeBlob(result.blob, result.fileName);
          }
        } catch (e) {
          if (!signal.aborted) {
            app.notifier.add({
              type: NotificationType.ERROR,
              message: e instanceof Error ? e.message : String(e),
            });
          }
        } finally {
          running.value = false;
        }
      }

      // Closing, replacing or removing the window (also when the print plugin is removed or
      // re-added) ends the request.
      onUnmounted(() => {
        controller?.abort();
        destroy();
        featureInfoListener();
      });

      return {
        running,
        state,
        config,
        enableLegendPrinting,
        enableFeatureInfoPrinting,
        printFeatureInfo,
        printLegend,
        createPdf,
      };
    },
  });
</script>

<style lang="scss" scoped></style>
