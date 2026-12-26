# CEL Baseball

CEL Baseball is an Expo and React Native application for recording and evaluating baseball pitchers using the CEL scoring methodology. It supports Android and web browsers.

## Development

```bash
npm ci
npm run typecheck
npm test
npm run web
```

To export the web application, run `npm run build:web`. To create an Android APK with the configured Expo project, run `eas build --platform android --profile preview`.

## Features

- Game history and local automatic saving, including unfinished entries and form drafts.
- Starting pitcher and reliever evaluation, with multiple pitching appearances in a single inning.
- Team and individual performance graphs, inning scores, and CSV and SVG exports.
- Large text and keyboard-aware layouts.

The scoring parameters are a configurable research proposal. The application implements the current agreed scoring rules, which require independent scientific validation.


## National Series archive

The app includes the 55 Las Tunas games listed by the official 65th National Series calendar on December 26, 2026. Each entry links to the official game box score and includes the published pitching table and available play-by-play records. Thirty games have CEL-ready records reconciled against the official pitching totals. Where the source contains missing or ambiguous records, the official data can be consulted without assigning unsupported CEL discounts.

Source: [Cuban Baseball official calendar](https://www.beisbolcubano.cu/general/calendario). Individual records use the official game ID in the box score URL.
