### Added

- **SignInPattern remembers the last account.** New `lastAccount` (`{ name, email, provider, initials? }`) puts a solid primary "Continue as Mila" Button first, then a Divider "or use another account", the providers and the form, with Sign in dropping to outline neutral.
- **SignInPattern providers can show brand logos.** Give a provider `logo` (your app's own mark) and it renders as an icon-only outline Button in one shared row, with `label` as its aria-label. Providers without a logo keep the labelled block Buttons.
- **SignInPattern `description`** sets the card description on the credentials step.

### Changed

- **SignInPattern shows a wrong password on the Password field, not in an Alert.** The card description stays, Forgot password sits at the end of the Password label row (under Sign in on small screens) and turns primary while the error shows.
- **SignInPattern no longer has the "Stay signed in 30 days" Checkbox.** `onSubmit` values no longer include `remember`.
- **SignInPattern layout:** the h1 reads "Sign in to {productName}", the logo and product name sit side by side, the invite line (or Sign up switch) moves inside the card, and the code step uses InputOTP lg (md on small screens) with "From your authenticator app, for {email}."
- **Button and IconButton allow one kind of custom SVG icon:** a decorative brand logo your app supplies, on an icon-only button whose `ariaLabel` names the provider.
