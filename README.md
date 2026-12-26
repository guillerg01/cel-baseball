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
