"use client";

import { useState } from "react";
import {
  SignInPattern,
  type SignInError,
  type SignInLastAccount,
  type SignInMode,
  type SignInProvider,
  type SignInStep,
} from "../../packages/kit/patterns/SignInPattern";
import { AgentixLogo, AppleLogo, GitHubLogo, GoogleLogo } from "../components/logos";
import styles from "../playground.module.css";

const PROVIDERS: SignInProvider[] = [
  { id: "google", label: "Continue with Google", logo: <GoogleLogo /> },
  { id: "apple", label: "Continue with Apple", logo: <AppleLogo /> },
  { id: "github", label: "Continue with GitHub", logo: <GitHubLogo /> },
];

const MILA: SignInLastAccount = {
  name: "Mila Novak",
  email: "mila@northwind.dev",
  provider: "Google",
  initials: "MN",
};

const WRONG_PASSWORD: SignInError = {
  title: "Email and password don't match.",
  detail: "4 tries left before a 15-minute lock.",
};

const AWAY = "Your agents kept working while you were away";

const EXPIRED_CODE: SignInError = {
  title: "That code expired.",
  detail: "Enter the new one from your app.",
};

/**
 * The sign-in pattern as a full screen in a <main>: no AppHeader, no SideNav. `view` is sign-in,
 * remembered (this device knows Mila), error (wrong password), code (step 2) or sign-up. Demo only:
 * no network. A password of "wrong" shows the wrong-password error on the Password field; any other
 * moves to the code step, where 000000 shows the expired-code error.
 */
export function SignInScreen({ view }: { view?: string }) {
  const [mode, setMode] = useState<SignInMode>(view === "sign-up" ? "sign-up" : "sign-in");
  const [step, setStep] = useState<SignInStep>(view === "code" ? "code" : "credentials");
  const [error, setError] = useState<SignInError | undefined>(view === "error" ? WRONG_PASSWORD : undefined);
  const [loading, setLoading] = useState(false);
  const lastAccount = view === "remembered" || view === "code" ? MILA : undefined;

  function later(done: () => void) {
    setError(undefined);
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      done();
    }, 800);
  }

  return (
    <main className={styles.screenPage}>
      <SignInPattern
        mode={mode}
        step={step}
        productName="Agentix"
        logo={<AgentixLogo />}
        description={view === "error" ? AWAY : undefined}
        lastAccount={lastAccount}
        providers={PROVIDERS}
        loading={loading}
        error={error}
        onSubmit={(values) =>
          later(() => {
            if (values.password === "wrong") {
              setError(WRONG_PASSWORD);
              return;
            }
            setError(undefined);
            setStep("code");
          })
        }
        onVerifyCode={(code) => later(() => setError(code === "000000" ? EXPIRED_CODE : undefined))}
        onBack={() => {
          setError(undefined);
          setStep("credentials");
        }}
        onBackupCode={() => {}}
        onProvider={() => {}}
        onForgotPassword={() => {}}
        onSwitchMode={view === "sign-up" ? setMode : undefined}
      />
    </main>
  );
}
