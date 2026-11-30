import React, { PropsWithChildren } from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';
import { colors } from '../src/mobile/theme';
import { serenaFaviconHref } from '../src/mobile/brandAssets';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <link rel="icon" type="image/svg+xml" href={serenaFaviconHref} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{
          __html: `
            html, body, #root {
              min-height: 100%;
              min-height: 100dvh;
              overflow-x: hidden;
              background: ${colors.background};
              touch-action: manipulation;
            }
            body {
              margin: 0;
              overscroll-behavior: none;
            }
            input, textarea, select {
              font-size: 16px !important;
            }
            * {
              -webkit-tap-highlight-color: transparent;
            }
            [role="button"], button {
              transition:
                transform 420ms cubic-bezier(0.18, 0.9, 0.2, 1.18),
                opacity 260ms ease,
                filter 260ms ease,
                box-shadow 320ms ease;
              will-change: transform, opacity;
            }
            body > div:not(#root)[style*="position: fixed"][style*="bottom"][style*="left"],
            [data-expo-dev-menu],
            [data-expo-dev-tools],
            [aria-label="Open developer menu"],
            .expo-dev-menu,
            .expo-dev-tools {
              display: none !important;
              pointer-events: none !important;
            }
          `,
        }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
