### Added

- **`--motion-enter-blur` token.** The light blur (4px) that kit content sharpens out of when it arrives or opens. It drops to 0 under `prefers-reduced-motion`.
- **Badge crossfades its text when it changes.** A text badge that goes from Running to Done (new words, icon or tone) fades the old words out and the new ones in through BlurCrossfade, while the badge's width glides to the new label on the same timing, so it never flashes wide and then snaps. A badge that doesn't change renders the same markup as before. Under reduced motion the label swaps at once.

### Changed

- **Calmer exit and tick motion.** The `exit` alias is now 400ms with ease-out (it was 320ms ease-in). The `tick` alias uses emphasized easing instead of spring-soft, so it no longer overshoots.
- **Collapsible glides open and closed.** The panel height glides with a fade and the chevron turns on the same timing, where it used to jump. A closed panel stays mounted and `inert` (it used to be `hidden`).
- **Accordion opens on the enter timing and folds on exit.** It was a 240ms glide; the body now also sharpens out of a light blur.
- **ToolCallCard's detail panel glides open and closed.** On close it folds, fades and blurs a little over the exit timing, then unmounts.
- **ListView rows fade a hover wash in and sink a little on press. Buttons sink a little on press.** None of this moves under reduced motion.
