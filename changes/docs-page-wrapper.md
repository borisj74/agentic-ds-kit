### Changed

- **Docs: every page shares one width and one inset.** Component, block, screen, pattern, showcase, foundations, docs and index pages now render in one wrapper: 32px top, 40px sides (16px on phones) and 64px bottom, with the content capped at `--layout-container-lg` (80rem) and centred beside the sidebar. Page leads stop at 40rem.
- **Docs: previews use one 24px inset (`--space-6`).** Component previews drop their second, nested 24px, and screen, pattern and showcase previews gain the same 24px around the frame that blocks already had.
