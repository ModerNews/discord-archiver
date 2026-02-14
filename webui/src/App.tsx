import { useState } from 'react'
import {Stack, Typography} from '@mui/material'
import { Subtitle1Button } from './components/Buttons'
import StatusIndicator from './components/StatusIndicator'
import ListContainer from './components/ListContainer'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <Stack 
        spacing = {2.5}
        justifyContent="flex-start"
        sx={{ height: '100%', px: 5, py: 4 }}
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
        <ListContainer title='1. Select Server'/>
        <ListContainer title='2. Select Channels'/>
    </Stack>
  )
}

export default App
