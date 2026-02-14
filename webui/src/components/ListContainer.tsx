import {Paper, Stack, Typography, Divider} from '@mui/material'

export default function ListContainer({ title, children }: { title: string; children: React.ReactNode[] }) {
  const hasChildren = children && children.length > 0;

  return (
    <Paper sx={{ 
            px: 3,
            py: 2,
            borderRadius: 3,
        }}
    >
      <Stack 
        spacing={2} 
        alignItems='flex-start'
        sx={{
            overflowY: hasChildren ? 'auto' : 'visible',
        }}
        divider={<Divider sx={{ borderColor: '#949BA4' }} />}
      >
        <Typography 
            variant='subtitle1'
        >
            {title}
        </Typography>
        
        {hasChildren && (
          <Stack 
            spacing={1.5}
            sx={{
                width: '100%',
            }}
          >
            {children}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
