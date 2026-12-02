import contract from "../../packages/kit/contracts/screens/settings-preferences.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const settingsPreferencesDoc: ScreenDoc = {
  slug: "settings-preferences",
  label: "Settings / Preferences",
  name: "SettingsPreferencesScreen",
  contract: contract as ScreenContract,
  lead: "One person's chat preferences as a whole page, under a settings nav.",
  details:
    "One person's chat preferences as a whole page: default model with Auto, language, appearance, chat tools, custom instructions and saved memories, under a settings nav. Import it once, pass the saved preferences and your callbacks; the SaveBar, loading skeletons and the empty memories state come with it.",
  usage: `import { SettingsPreferencesScreen } from "agentic-ds-kit";

export default function PreferencesPage({ preferences, loading }) {
  // The screen renders its own settings nav and <main>: don't wrap it in another main.
  return (
    <SettingsPreferencesScreen
      preferences={preferences}            // { model, language, appearance, tools, instructions, memories, options? }
      loading={loading}                    // Skeletons in the real layout
      empty={preferences?.memories.length === 0}
      onSave={(next) => savePreferences(next)}  // a promise shows "Saving", a rejection "Not saved"
      onNavigate={(to) => router.push(to === "app" ? "/" : to === "chat" ? "/chat" : \`/settings/\${to}\`)}
      onForgetMemory={(id) => forgetMemory(id)}
      workspace={{ name: "Northwind" }}
      user={{ name: "Maya Chen", email: "maya@northwind.example" }}
    />
  );
}`,
};
