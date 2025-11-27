#!/usr/bin/env bun
import React from 'react';
import { render } from 'ink';
import { App } from './src/app';
import { ensureApiKey } from './src/utils/apiKeyInit';
import {
  clearScreen,
  restoreScreen,
  setupExitHandlers,
} from './src/utils/terminal-screen';

// Switch to alternate screen buffer (saves current screen and clears it)
clearScreen();

// Set up exit handlers to restore screen on any exit scenario
setupExitHandlers();

try {
  // Ensure API key is available before starting the app
  await ensureApiKey();

  const { waitUntilExit } = render(React.createElement(App), {
    patchConsole: false,
  });

  await waitUntilExit();
  restoreScreen();
} catch (error) {
  restoreScreen();
  throw error;
}
