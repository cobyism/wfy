import React, { useState, useMemo } from 'react';
import { Box, Text, useInput, useApp, useStdout } from 'ink';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { NodeList } from './components/NodeList';
import { WorkflowyClient } from './api/client';
import { useNavigation } from './hooks/useNavigation';
import { loadApiKey, getCredentialsPath } from './utils/credentials';

interface AppProps {
  credentialsPath?: string;
}

export const App: React.FC<AppProps> = ({ credentialsPath }) => {
  const [activeTab, setActiveTab] = useState<'nodes' | 'help'>('nodes');
  const { stdout } = useStdout();

  const credPath = credentialsPath || getCredentialsPath();

  // Load API key - it's guaranteed to exist because index.ts ensures it
  const apiKey = useMemo(() => {
    // 1. Check environment variable first
    const envKey = process.env.WORKFLOWY_API_KEY;
    if (envKey && envKey.trim().length > 0) {
      return envKey.trim();
    }

    // 2. Load from credentials file (guaranteed to exist)
    const fileKey = loadApiKey(credPath);
    return fileKey || '';
  }, [credPath]);

  const client = useMemo(() => new WorkflowyClient(apiKey), [apiKey]);

  const { currentId, path, navigateTo, navigateUp, lastPoppedId } =
    useNavigation();

  const { exit } = useApp();

  // Calculate explicit heights for each section
  // Header: 1 content line + 2 border lines (top/bottom) = 3 lines (renders naturally)
  // Footer: 1 content line + 2 border lines (top/bottom) = 3 lines (renders naturally)
  // Middle section: remaining space, with border (2 lines) around content
  const terminalHeight = stdout.rows || 24;
  const headerHeight = 3; // Header renders at natural height
  const footerHeight = 3; // Footer renders at natural height
  const middleBorderHeight = 2; // top and bottom border of middle section
  // Middle section total height = terminal - header - footer
  // Middle content height = middle section total - border
  const middleSectionTotalHeight = Math.max(
    middleBorderHeight + 1,
    terminalHeight - headerHeight - footerHeight
  );
  const middleContentHeight = Math.max(
    1,
    middleSectionTotalHeight - middleBorderHeight
  );

  useInput((input, key) => {
    if (input === 'q') {
      exit();
    }
    if (input === '?') {
      setActiveTab(activeTab === 'help' ? 'nodes' : 'help');
    }
  });

  return (
    <Box flexDirection="column">
      <Header path={path} />
      <Box
        height={middleSectionTotalHeight}
        borderStyle="single"
        borderColor="gray"
      >
        {activeTab === 'nodes' ? (
          <NodeList
            client={client}
            parentId={currentId}
            grandparentId={
              path.length > 1 ? path[path.length - 2]?.id : undefined
            }
            onNavigate={(id: string, name: string) => navigateTo(id, name)}
            onNavigateUp={navigateUp}
            initialSelectedId={lastPoppedId}
            availableHeight={middleContentHeight}
          />
        ) : (
          <Box flexDirection="column" padding={1} height={middleContentHeight}>
            <Text bold>Keyboard Shortcuts:</Text>
            <Text> ↑/↓ : Select node</Text>
            <Text> → : Expand / Zoom in</Text>
            <Text> ← : Collapse / Zoom out</Text>
            <Text> Enter : Zoom in / Edit</Text>
            <Text> c : Create new node</Text>
            <Text> d/Del : Delete node</Text>
            <Text> Space : Complete/Uncomplete</Text>
            <Text> Tab : Indent (move to previous sibling)</Text>
            <Text> Shift+Tab : Outdent (move to grandparent)</Text>
            <Text> t : Toggle full text</Text>
            <Text> ? : Toggle this help</Text>
            <Text> q : Quit</Text>
          </Box>
        )}
      </Box>
      <Footer />
    </Box>
  );
};
