/**
 * SignInPattern: SSO above the form, Card h1, the remembered account, logo providers, the server
 * error on the Password field, the code step (step + onVerifyCode) and focus moves. The pattern is copy-in source (not in dist), so this
 * transpiles it with TypeScript into a temp folder inside the kit, points its ../../ui imports at the
 * built kit (dist), and renders it with SSR and jsdom. `npm test` builds first.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import ts from "typescript";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let JSDOM = null;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  JSDOM = null;
}
const skip = JSDOM ? false : "jsdom is not installed";

const kitDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = mkdtempSync(join(kitDir, ".sign-in-test-"));

let h;
let act;
let render;
let createRoot;
let dom;
let SignInPattern;
let errorText;
const mounted = [];

function transpile() {
  const source = readFileSync(join(kitDir, "patterns/SignInPattern/SignInPattern.tsx"), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      verbatimModuleSyntax: false,
    },
  });
  const code = outputText
    .replace(/import\s+"\.\/SignInPattern\.css";?/, "")
    .replace(/from "\.\.\/\.\.\/ui\/(\w+)"/g, (_, name) => `from "${pathToFileURL(join(kitDir, `dist/ui/${name}/${name}.js`)).href}"`);
  const file = join(out, "SignInPattern.mjs");
  writeFileSync(file, code);
  return file;
}

before(async () => {
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  if (!skip) {
    dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
    const { window } = dom;
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    for (const [key, value] of Object.entries({
      window,
      document: window.document,
      navigator: window.navigator,
      HTMLElement: window.HTMLElement,
      Node: window.Node,
      Element: window.Element,
      Event: window.Event,
      MouseEvent: window.MouseEvent,
      getComputedStyle: window.getComputedStyle.bind(window),
    })) {
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    ({ createRoot } = await import("react-dom/client"));
  }
  ({ SignInPattern, errorText } = await import(pathToFileURL(transpile()).href));
});

after(async () => {
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  dom?.window.close();
  rmSync(out, { recursive: true, force: true });
});

const PROVIDERS = [{ id: "sso", label: "Continue with company SSO" }];
const logoProviders = () => ["Google", "Apple", "GitHub"].map((name) => ({
  id: name.toLowerCase(),
  label: `Continue with ${name}`,
  logo: h("svg", { "data-logo": name, "aria-hidden": "true" }),
}));
const MILA = { name: "Mila Novak", email: "mila@northwind.dev", provider: "Google", initials: "MN" };
const WRONG = { title: "Email and password don't match.", detail: "4 tries left before a 15-minute lock." };

const ssr = (props) => render(h(SignInPattern, props));

async function mount(props) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(h(SignInPattern, props)));
  return {
    container,
    rerender: (next) => act(async () => root.render(h(SignInPattern, next))),
  };
}

/** Sets a React-controlled input's value the way typing does. */
function type(input, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  setter.call(input, value);
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
}

describe("SignInPattern credentials step", () => {
  test("Card title is the h1; SSO sits above the email form under Divider 'or use email'", () => {
    const html = ssr({ providers: PROVIDERS });
    assert.match(html, /<h1[^>]*>Sign in<\/h1>/);
    assert.ok(!html.includes("<h2"));
    const sso = html.indexOf("Continue with company SSO");
    const divider = html.indexOf("or use email");
    const form = html.indexOf("<form");
    assert.ok(sso > 0 && sso < divider && divider < form, "SSO, then Divider, then the form");
    assert.match(html, /autoComplete="username"|autocomplete="username"/i);
    assert.match(html, /autocomplete="current-password"/i);
    assert.ok(!html.includes("Stay signed in"), "no stay-signed-in Checkbox");
    assert.ok(!html.includes('type="checkbox"'));
  });

  test("productName names the h1: Sign in to {productName}", () => {
    assert.match(ssr({ productName: "Agentix" }), /<h1[^>]*>Sign in to Agentix<\/h1>/);
    assert.match(ssr({ mode: "sign-up", productName: "Agentix" }), /<h1[^>]*>Create an account<\/h1>/);
  });

  test("logo providers: icon-only outline Buttons in one row, label as aria-label", () => {
    const html = ssr({ providers: logoProviders() });
    assert.match(html, /class="sign-in-pattern__logos"/);
    for (const name of ["Google", "Apple", "GitHub"]) {
      assert.match(html, new RegExp(`aria-label="Continue with ${name}"`));
      assert.match(html, new RegExp(`data-logo="${name}"`));
    }
    assert.ok(!html.includes(">Continue with Google<"), "no visible label on logo providers");
    assert.ok(html.indexOf("Continue with GitHub") < html.indexOf("or use email"));
  });

  test("remembered: Continue as Mila first, Divider 'or use another account', providers, then the form with an outline Sign in", () => {
    const html = ssr({ productName: "Agentix", lastAccount: MILA, providers: logoProviders(), onForgotPassword() {} });
    const cont = html.indexOf(">Continue as Mila<");
    const divider = html.indexOf("or use another account");
    const google = html.indexOf('aria-label="Continue with Google"');
    const form = html.indexOf("<form");
    assert.ok(cont > 0 && cont < divider && divider < google && google < form, "Continue, Divider, providers, form");
    assert.ok(!html.includes(">or use email<"));
    assert.match(html, /mila@northwind\.dev · Google/, "email and provider in the card description");
    assert.match(html, /aria-label="Mila Novak"[^>]*>MN</, "Avatar initials");
    // Continue is the one solid primary (lg); Sign in drops to outline neutral.
    const submit = html.match(/<button[^>]*type="submit"[^>]*>/)[0];
    assert.match(submit, /_outline_/);
    assert.match(submit, /_neutral_/);
    assert.equal((html.match(/_solid_[^"]*_primary_/g) ?? []).length, 1, "one solid primary");
    assert.match(html, /<button[^>]*_lg_[^>]*_solid_[^>]*>(?:(?!<\/button>).)*Continue as Mila/);
  });

  test("description prop replaces the default and stays with an error", () => {
    const html = ssr({ description: "Your agents kept working while you were away", error: WRONG });
    assert.match(html, />Your agents kept working while you were away</);
    assert.ok(!html.includes("Use your work account."));
  });

  test("one solid primary; invite line instead of Sign up when onSwitchMode is left out", () => {
    const html = ssr({ providers: PROVIDERS, onForgotPassword() {} });
    assert.equal((html.match(/type="submit"/g) ?? []).length, 1);
    assert.match(html, /No account\? Ask your admin for an invite\./);
    assert.ok(!html.includes(">Sign up<"));
    const withSwitch = ssr({ onSwitchMode() {} });
    assert.match(withSwitch, />Sign up</);
    assert.ok(!withSwitch.includes("Ask your admin"));
  });

  test("error { title, detail }: the Password Field error, no Alert, description stays", () => {
    const html = ssr({ error: WRONG });
    assert.ok(!html.includes('role="alert"'), "no Alert on the credentials step");
    assert.match(html, /Email and password don(&#x27;|')t match\. 4 tries left before a 15-minute lock\./);
    assert.match(html, /type="password"[^>]*aria-invalid="true"|aria-invalid="true"[^>]*type="password"/);
    assert.match(html, />Use your work account\.</);
  });

  test("error as a plain string lands on the Password field too", () => {
    const html = ssr({ error: "Something went wrong. Try again." });
    assert.ok(!html.includes('role="alert"'));
    assert.match(html, /Something went wrong\. Try again\./);
  });

  test("Forgot password sits after the Password input and before Sign in (tab order)", () => {
    const html = ssr({ onForgotPassword() {} });
    const password = html.indexOf('type="password"');
    const forgot = html.indexOf("Forgot password?");
    const submit = html.indexOf('type="submit"');
    assert.ok(password > 0 && password < forgot && forgot < submit);
    assert.match(html, /class="sign-in-pattern__forgot"/);
  });

  test("invite line sits inside the card", () => {
    const html = ssr({});
    const cardEnd = html.lastIndexOf("</div>");
    assert.ok(html.indexOf("Ask your admin") < cardEnd);
    assert.ok(html.indexOf("Ask your admin") > html.indexOf("</form>"));
  });

  test("errorText joins title and detail, and passes strings through", () => {
    assert.equal(errorText(undefined), "");
    assert.equal(errorText("Plain"), "Plain");
    assert.equal(errorText({ title: "That code expired." }), "That code expired.");
    assert.equal(errorText({ title: "That code expired.", detail: "Enter the new one." }), "That code expired. Enter the new one.");
  });

  test("a new server error clears the password, keeps the email and focuses Password", { skip }, async () => {
    const { container, rerender } = await mount({ onSubmit() {} });
    const [email, password] = container.querySelectorAll("input[type=email], input[type=password]");
    await act(async () => type(email, "maya.chen@northwind.com"));
    await act(async () => type(password, "hunter22"));
    await rerender({ onSubmit() {}, error: WRONG });
    assert.equal(email.value, "maya.chen@northwind.com");
    assert.equal(password.value, "");
    assert.ok(document.activeElement === password);
  });

  test("Enter with an empty form shows Field errors and focuses the email", { skip }, async () => {
    let submitted = false;
    const { container } = await mount({ onSubmit: () => (submitted = true) });
    const form = container.querySelector("form");
    await act(async () => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
    assert.equal(submitted, false);
    assert.match(container.innerHTML, /Enter your work email\./);
    assert.ok(document.activeElement === container.querySelector("input[type=email]"));
  });
});

describe("SignInPattern code step", () => {
  test("step code: h1 'Enter your code', InputOTP 3+3 one-time-code, Verify is the only primary", () => {
    const html = ssr({ step: "code", providers: PROVIDERS, onSwitchMode() {} });
    assert.match(html, /<h1[^>]*>Enter your code<\/h1>/);
    assert.match(html, />From your authenticator app\.</);
    assert.match(html, /class="_root_[^"]*_lg_/, "InputOTP lg on wide screens");
    assert.match(html, />6-digit code</);
    assert.match(html, />The code changes every 30 seconds\.</);
    assert.match(html, /autocomplete="one-time-code"/i);
    assert.match(html, /inputmode="numeric"/i);
    assert.match(html, />Verify</);
    assert.equal((html.match(/type="submit"/g) ?? []).length, 1);
    assert.ok(!html.includes("Continue with company SSO"), "no SSO on the code step");
    assert.ok(!html.includes(">Sign up<"), "no footer on the code step");
  });

  test("code step names the remembered email in the description", () => {
    const html = ssr({ step: "code", lastAccount: MILA });
    assert.match(html, />From your authenticator app, for mila@northwind\.dev\.</);
  });

  test("Back and Use a backup code show only with their callbacks, as ghost buttons under Verify", () => {
    const none = ssr({ step: "code" });
    assert.ok(!none.includes(">Back<") && !none.includes("Use a backup code"));
    const both = ssr({ step: "code", onBack() {}, onBackupCode() {} });
    const verify = both.indexOf(">Verify<");
    assert.ok(verify > 0 && verify < both.indexOf("Back<") && both.indexOf("Back<") < both.indexOf("Use a backup code"));
    assert.equal((both.match(/type="submit"/g) ?? []).length, 1, "Back and backup code are not submit buttons");
  });

  test("error on the code step is the Field error, not an Alert", () => {
    const html = ssr({ step: "code", error: { title: "That code expired.", detail: "Enter the new one from your app." } });
    assert.ok(!html.includes('role="alert"'), "no Alert on the code step");
    assert.match(html, /That code expired\. Enter the new one from your app\./);
    assert.match(html, /aria-invalid="true"/);
  });

  test("moving to the code step focuses the code; Verify sends the 6 digits", { skip }, async () => {
    const codes = [];
    const props = { onSubmit() {}, onVerifyCode: (code) => codes.push(code) };
    const { container, rerender } = await mount(props);
    await rerender({ ...props, step: "code" });
    const input = container.querySelector('input[autocomplete="one-time-code"]');
    assert.ok(document.activeElement === input);

    const form = container.querySelector("form");
    await act(async () => type(input, "482"));
    await act(async () => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
    assert.deepEqual(codes, [], "partial code is not sent");
    assert.match(container.innerHTML, /Enter the 6-digit code\./);

    await act(async () => type(input, "482917"));
    await act(async () => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
    assert.deepEqual(codes, ["482917"]);

    await rerender({ ...props, step: "code", error: "That code expired." });
    assert.equal(input.value, "", "the slots clear on a new error");
    assert.ok(document.activeElement === input);

    let backs = 0;
    await rerender({ ...props, step: "code", onBack: () => backs++ });
    const back = [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Back"));
    await act(async () => back.click());
    assert.equal(backs, 1);
    await rerender({ ...props, step: "credentials" });
    assert.ok(document.activeElement === container.querySelector("input[type=password]"), "back returns to Password");
  });
});
