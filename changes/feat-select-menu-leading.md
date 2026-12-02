### Added

- **DropdownMenu items can lead with an avatar or a status dot.** Set `avatar` (a kit Avatar named by the label, sm (24) in sm and md menus, md (32) in lg; an sm row with an avatar grows to 32px) or `dot` (`neutral`, `success`, `warning`, `danger` or `info`) on an item. Both are hidden from screen readers; a presence word is read after the label. Avatar wins over dot, and dot over icon.
- **Select options take `icon`, `avatar`, `dot` and `description`.** Rows show them like DropdownMenu items, with the description muted after the label. When one value is picked, its avatar (sm at sm and md, md at lg), dot or icon leads the trigger. Search and typeahead still match the label only.
- **DropdownMenu `triggerLeading`** puts one icon, avatar or dot before the label on a field trigger. Select sets it for you.
