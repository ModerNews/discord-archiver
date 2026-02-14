import { Box, Stack, Tooltip, Typography } from "@mui/material";

export default function StatusIndicator() {
  return (
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <Box
        sx={{
          width: "0.8rem",
          height: "0.8rem",
          borderRadius: "50%",
          bgcolor: "success.main",
        }}
      />
      <Typography variant="body2" color="text.secondary">
        Status: Healthy
      </Typography>
        <Tooltip 
          title="Detailed status information goes here" 
          arrow
          placement="top"
        >
          <Box 
            component="span" 
            className="material-symbols-outlined" 
            sx={{ 
              fontSize: "1.2rem", 
              color: "text.secondary", 
              cursor: "pointer", 
              display: "inline-flex",
              alignItems: "center",
              userSelect: "none",
              '&:hover': { color: 'text.primary' } 
            }}
          >
            info
          </Box>
        </Tooltip>
    </Stack>
  );
}
