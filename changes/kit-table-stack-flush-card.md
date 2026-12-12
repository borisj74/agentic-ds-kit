### Fixed

- **Table `stack` rows fill the container when the table has a `footer`.** Below 480px the footer row now stacks too, with its label at the start and the total at the end, before the row menu slot. Before, stacked rows shrank to the first column's width, for example in a flush Card at a 390px viewport.
