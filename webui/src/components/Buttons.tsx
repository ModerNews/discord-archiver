import {styled, Button} from "@mui/material";

const ButtonBase = styled(Button)(({ theme }) => ({
    padding: theme.spacing(1, 3),
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.text.primary,
    borderRadius: "8px",
    width: "fit-content",
}));

const H5Button = styled(ButtonBase)(({ theme }) => ({
    ...theme.typography.h5,
}));

const Subtitle1Button = styled(ButtonBase)(({ theme }) => ({
    ...theme.typography.subtitle1,
}));

export {H5Button, Subtitle1Button};
