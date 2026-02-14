import { createTheme, responsiveFontSizes } from "@mui/material/styles";

let theme = createTheme({
  spacing: 4,
  palette: {
    mode: "dark",
    background: {
      default: "#2C2D32",
      paper: "#323339",
    },
    primary: {
      main: "#5865F2",
    },
    success: {
      main: "#56C763",
    },
    text: {
      primary: "#E3E3E3",
      secondary: "#949BA4",
    },
    divider: "#949BA4",
  },
  typography: {
    fontFamily: '"Noto Sans", sans-serif',
    h1: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    h2: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    h3: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    h4: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    h5: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    h6: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    subtitle1: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    subtitle2: { fontWeight: 300 },
    caption: { fontWeight: 300 },
    overline: { fontWeight: 300 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
        },
      },
    },
  },
});

theme = responsiveFontSizes(theme);

export default theme;
