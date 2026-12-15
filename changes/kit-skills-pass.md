### Changed

- **The `prototype-from-kit` skill now says where layout around a kit component goes and how screens fit in.** Put that layout on a wrapper element you own, not in `className` on the kit root. A screen renders its own nav and `<main>`, so don't wrap it in another `<main>`; screen contracts are in `contracts/screens/`.
