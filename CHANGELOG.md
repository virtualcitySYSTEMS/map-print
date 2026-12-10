# v4.1.0

- Added `pdfLayoutProvider` configuration option allowing another plugin to provide a custom PDF layout by implementing `createPdf(context)`. The interface is documented in the README section "Custom PDF layouts". It is versioned (PDF layout API 1.0.0): providers declare the supported versions in `pdfLayoutApi` and receive the current one as `context.apiVersion`. A request lives as long as the PDF window that started it: `context.signal` is aborted when the window is closed or replaced, or the print plugin is removed, and the result of an aborted request is ignored (see "Request lifecycle"). Providers without `createPdf` fall back to the default layout, and invalid results are reported to the user. On phone-width screens, where only one window can be open, the default layout is always used. In the config editor, the provider is selected from the loaded plugins declaring `pdfLayoutApi`; incompatible ones are listed but disabled.
- Fixed overlapping map renders (PDF, JPG, PDF layout providers) leaving the map at a wrong resolution or size: renders are now run one after the other
- Fixed the JPG window staying busy without an error message when creating the image failed
- Fixed a raw browser error being shown instead of a translated message when the JPG is too large to be created
- Fixed the JPG still being downloaded after its window was closed while it was created
- Fixed the FeatureInfo option of the PDF window being offered when `printFeatureInfo` is disabled, after selecting a feature while the window is open
- Fixed the PDF window staying busy without an error message when collecting the PDF content (e.g. map information, map link, overlays) failed
- Fixed an empty contact section being printed when all contact details are empty
- Fixed an empty map information section being printed when neither the oblique image name nor the coordinates apply
- Fixed event listeners being leaked each time a PDF with copyright was created

# v4.0.2

- Included Swipe Tool overlay (divider line and labels) in exported PDF and JPG when active
- Fixed copyright symbol on PDF

# v4.0.1

- Added new configuration options extending the Map Information section of the PDF:
  - `printObliqueName`, printing the name of the current oblique image;
  - `printCoordinates`, printing the coordinates of the center of the map or of the camera in Panorama;
  - `coordinatesProj`, allowing to print the coordinates in another CRS than the default WGS84
  - `printLinkToMap`, allowing to print a link to the map
- Updated jsPDF dependency to version 4.x

# v4.0.0

- Updated @vcmap/core and @vcmap/ui to version 6.2
- Added support for Panorama Map

# v3.0.1

- Updated jsPDF Dependency to version 3.x

# v3.0.0

- Updated @vcmap/core and @vcmap/ui to version 6.1
- Added support for Ui mobile view

# v2.1.0

- Converted Print plugin to TypeScript
- Moved render Screenshot functionality to @vcmap/core
- Added FeatureInfo Window printing option
- Added Legend printing option
- Fixed a bug where a same Copyright entry could be printed multiple times
- Improved clarity of the ConfigEditor labels

# v2.0.2

- Fixed a bug where the App logo would not be printed in PDF

# v2.0.1

- Added input validation to config editor and ensures correct types for default values.
- Fixed buggy toJSON function of plugin

# v2.0.0

- Updated @vcmap/core and @vcmap/ui to version 6.x
- Fixed plugin crash when logo can not be loaded due to CORS error.
- Added `crossOrigin="anonymous"` to image loading logo.
- Added copyright to screenshot.

# v1.0.11

- Fixed a bug where every layer had white background, which covered layers below

# v1.0.10

- Changed transparent background to be white instead of black

# v1.0.9

- Fixed a bug where screenshots with active geojson layer had transparency issues
- Fixed a bug where some flags in could not be changed in the Plugin Editor

# v1.0.8

- Fixed i18n en
- audit fix

# v1.0.7

- Fixed deactivate on destroy
- Fixed swipe element titles translation
- Added getDefaultOptions and toJSON API
- Added plugin config editor

# v1.0.0

Export plugin
