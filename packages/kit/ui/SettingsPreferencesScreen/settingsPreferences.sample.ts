import type {
  Preferences,
  PreferencesOptions,
  SettingsPreferencesUser,
  SettingsPreferencesWorkspace,
} from "./SettingsPreferencesScreen.types";

/** Example options: Auto first, then three example models; replace with your own. */
export const SAMPLE_PREFERENCE_OPTIONS: PreferencesOptions = {
  models: [
    { id: "auto", name: "Auto", description: "Picks a model for each message", recommended: true },
    { id: "swift", name: "Swift", vendor: "Example models", description: "Quick answers", contextWindow: "128K", costTier: "Low" },
    { id: "balanced", name: "Balanced", vendor: "Example models", description: "Everyday work", contextWindow: "200K", costTier: "Standard" },
    { id: "deep", name: "Deep", vendor: "Example models", description: "Long reasoning", contextWindow: "200K", costTier: "High" },
  ],
  languages: [
    { value: "en-US", label: "English (US)" },
    { value: "en-GB", label: "English (UK)" },
    { value: "de", label: "Deutsch" },
    { value: "es", label: "Español" },
    { value: "fr", label: "Français" },
    { value: "it", label: "Italiano" },
    { value: "ja", label: "日本語" },
    { value: "pt-BR", label: "Português (Brasil)" },
    { value: "sr", label: "Srpski" },
  ],
  tools: [
    { value: "web-search", title: "Web search", description: "Look things up and cite the sources" },
    { value: "code", title: "Code execution", description: "Run code to work with data and files" },
    { value: "images", title: "Image generation", description: "Draw images from a description" },
    { value: "files", title: "File reading", description: "Read the files you attach" },
  ],
};

/** Example saved preferences, used when the screen gets no `preferences`. */
export const SAMPLE_PREFERENCES: Preferences = {
  model: "auto",
  language: "en-US",
  appearance: "system",
  tools: ["web-search", "files"],
  instructions: {
    enabled: true,
    aboutYou: "Product designer on a small team. I work mostly in Figma and React.",
    style: "Short answers first, then detail if I ask. Plain words, no emoji.",
  },
  memories: [
    { id: "m1", content: "Prefers metric units", source: "From a chat · 12 Oct", age: "6w" },
    { id: "m2", content: "Works in the Europe/Belgrade time zone", source: "From a chat · 3 Nov", age: "3w" },
    { id: "m3", content: "Team design system is called Nistha", source: "From a chat · 21 Nov", age: "1w" },
  ],
  options: SAMPLE_PREFERENCE_OPTIONS,
};

export const SAMPLE_WORKSPACE: SettingsPreferencesWorkspace = { name: "Northwind Studio" };

export const SAMPLE_USER: SettingsPreferencesUser = { name: "Maya Chen", email: "maya@northwind.example" };
