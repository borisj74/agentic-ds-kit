### Fixed

- **The prototype-from-kit skill lists screens and the full build order.** It now names the `screen` group and `level`, and says to start from the biggest piece that fits: screen, then pattern, block, organism, molecule, atom.
- **The prototype-from-kit skill no longer hard-codes a pattern list.** It points to the index entries with `group: "pattern"` and says to skip deprecated ones, so the list can't go stale.
