// A plain anchor in place of next/link, for server-rendering kit parts in node tests.
import { createElement } from "react";

export default function Link({ href, prefetch, replace, scroll, ...rest }) {
  void prefetch;
  void replace;
  void scroll;
  return createElement("a", { href, ...rest });
}
