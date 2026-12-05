### Changed

- **AgentFleet, AgentLanes and UsageMeter use Card sm's spacing.** Each card now has 16 padding and a 12 gap, like Card sm and the other agent cards. AgentFleet's cards get tighter: padding 24 to 16 and gap 20 to 12. UsageMeter's padding goes from 20 to 16 and its gap from 16 to 12. AgentLanes' padding goes from 12 to 16.
- **Row heights and sizes sit on the spacing scale.**
  - Table header rows (32 / 40 / 48), DataGrid rows (44, and 36 when sm), the NavigationMenu link and the DropdownMenu nav trigger (36) now come from control-height and space tokens. They keep their sizes.
  - InputOTP slots (28 / 36 / 44) and Textarea minimum heights (80 / 104 / 128) do the same.
- **Chart legend swatches are on the grid.** The square swatch goes from 10 to 8, the same size as the dot. The line swatch is 2 tall instead of 2.5.
