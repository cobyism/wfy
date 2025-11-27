/**
 * Terminal screen management utilities.
 * Handles switching to alternate screen buffer and restoring on exit.
 */

let restored = false;

/**
 * Switch to alternate screen buffer (saves current screen and clears it)
 */
export function clearScreen(): void {
  process.stdout.write('\x1b[?1049h');
}

/**
 * Restore the original screen buffer.
 * This function is idempotent - it will only restore once.
 */
export function restoreScreen(): void {
  if (!restored) {
    process.stdout.write('\x1b[?1049l');
    restored = true;
  }
}

/**
 * Set up all exit handlers to ensure screen is restored on any exit scenario.
 */
export function setupExitHandlers(): void {
  const cleanup = () => {
    restoreScreen();
    process.exit(0);
  };

  // Handle various exit scenarios
  process.on('SIGINT', cleanup); // Ctrl+C
  process.on('SIGTERM', cleanup); // Termination signal
  process.on('exit', restoreScreen); // Normal exit
  process.on('uncaughtException', (error) => {
    restoreScreen();
    console.error('Uncaught exception:', error);
    process.exit(1);
  });
  process.on('unhandledRejection', (reason) => {
    restoreScreen();
    console.error('Unhandled rejection:', reason);
    process.exit(1);
  });
}

/**
 * Reset the restored state (useful for testing)
 */
export function resetRestoredState(): void {
  restored = false;
}

