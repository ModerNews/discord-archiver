import { useCallback, useRef, useState } from 'react'
import {Stack, Typography} from '@mui/material'
import { Subtitle1Button } from './components/Buttons'
import StatusIndicator from './components/StatusIndicator'
import SelectableListContainer from './components/SelectableListContainer'
import MultipleChoiceListContainer from './components/MultipleChoiceListContainer'
import type { ListItem } from './components/SelectableListContainer'
import type { ChannelMap } from './components/MultipleChoiceListContainer'
import { useAPI } from './hooks/useAPI'
import { useAPIContext } from './contexts/APIContext'
import { routes } from './api/routes'
import './App.css'

function App() {
  const api = useAPIContext();
  const [selectedServer, setSelectedServer] = useState<string | null>(null)
  const selectedChannelsRef = useRef<Set<string>>(new Set());
  const { data: servers, loading: serversLoading, refetch: refreshServers } = useAPI<ListItem[]>(routes.serverList)
  const { data: channels, loading: channelsLoading, error: channelsError } = useAPI<ChannelMap>(selectedServer ? routes.serverChannels(selectedServer) : null)

  return (
    <Stack
        spacing = {2.5}
        justifyContent="flex-start"
        sx={{ height: '100%', px: 5, py: 4, boxSizing: 'border-box', overflow: 'hidden' }}
    >
        <Stack
            spacing={2.5}
        >
            <Stack
                sx={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                }}
            >
                <Typography variant='h5'>Discord Archiver</Typography>
                <StatusIndicator />
            </Stack>
            <Subtitle1Button variant='contained' onClick={() => setCount(count + 1)} startIcon={<span className="material-symbols-outlined">add</span>}>Invite Bot to Server</Subtitle1Button>
        </Stack>
        <Stack spacing={2.5} sx={{ flexGrow: 1, minHeight: 0 }}>
            <SelectableListContainer
                sx={selectedServer ? { flexShrink: 0 } : undefined}
                title='1. Choose a server:'
                items={servers ?? []}
                loading={serversLoading}
                onSelect={setSelectedServer}
                onRefresh={refreshServers}
            />
            <MultipleChoiceListContainer
                title='2. Choose channels:'
                items={selectedServer ? (channels ?? null) : null}
                loading={channelsLoading}
                error={channelsError}
                onSelectionChange={useCallback((s: Set<string>) => { selectedChannelsRef.current = s; }, [])}
            />
        </Stack>
        <Subtitle1Button
            variant='contained'
            startIcon={<span className="material-symbols-outlined">archive</span>}
            disabled={!selectedServer}
            onClick={() => {
                const channels = [...selectedChannelsRef.current];
                if (channels.length > 0) {
                    api.post(routes.archive, { channels });
                }
            }}
            sx={{
                mt: 'auto',
                mb: 'env(safe-area-inset-bottom, 16px)',
                width: "100%"
            }}
        >Start Archiving</Subtitle1Button>
    </Stack>
  )
}

export default App
