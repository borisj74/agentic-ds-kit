import type { PickerModel } from "../ModelPicker/ModelPicker.types";
import type { KitIcon } from "../Button/lucideName";

/** Light, dark, or follow the operating system. */
export type PreferencesAppearance = "light" | "dark" | "system";

/** Where the screen asks the app to go: a settings section, back to the app, or a new chat (the empty memories action). */
export type SettingsPreferencesDestination =
  | "general"
  | "preferences"
  | "notifications"
  | "privacy"
  | "billing"
  | "connectors"
  | "app"
  | "chat";

export interface PreferencesMemory {
  id: string;
  content: string;
  /** e.g. "From a chat · 12 Oct" */
  source?: string;
  /** e.g. "3w" */
  age?: string;
}

export interface PreferencesTool {
  value: string;
  title: string;
  description?: string;
  disabled?: boolean;
}

export interface PreferencesLanguage {
  value: string;
  label: string;
}

export interface PreferencesOptions {
  /** ModelPicker models. Put `{ id: "auto", name: "Auto" }` first to offer Auto. */
  models: PickerModel[];
  languages: PreferencesLanguage[];
  tools: PreferencesTool[];
}

export interface Preferences {
  /** A model id from options.models, e.g. "auto". */
  model: string;
  /** A language value from options.languages. */
  language: string;
  appearance: PreferencesAppearance;
  /** Values of the chat tools that are on. */
  tools: string[];
  instructions: {
    enabled: boolean;
    aboutYou: string;
    style: string;
  };
  memories: PreferencesMemory[];
  /** The choices for model, language and tools. Sample options when omitted. */
  options?: PreferencesOptions;
}

export interface SettingsPreferencesWorkspace {
  name: string;
  /** Brand mark icon instead of the first letter of the name. */
  icon?: KitIcon;
}

export interface SettingsPreferencesUser {
  name: string;
  /** Second line in the account row, e.g. an email. */
  email?: string;
  /** Avatar image. Initials from the name otherwise. */
  src?: string;
}

/** The saved preferences, without the option lists and memories (memories are forgotten one by one). */
export type SavedPreferences = Omit<Preferences, "options" | "memories">;

export interface SettingsPreferencesScreenProps {
  /** Saved preferences. Sample data when omitted. */
  preferences?: Preferences;
  /** Save changes. Return a promise to show the saving state; a rejection shows "Not saved". */
  onSave?: (preferences: SavedPreferences) => void | Promise<void>;
  /** A settings nav row, Back to app, or Start a chat on the empty memories state. */
  onNavigate?: (destination: SettingsPreferencesDestination) => void;
  /** When the preferences were last saved, shown as given, e.g. "10:42": the SaveBar reads "Saved at 10:42". */
  savedAt?: string;
  /** Called after the Forget confirm in the memory list. The screen drops the row at once. */
  onForgetMemory?: (id: string) => void;
  /** Settings nav brand. */
  workspace?: SettingsPreferencesWorkspace;
  /** Account row at the foot of the settings nav. */
  user?: SettingsPreferencesUser;
  /** Skeletons in the real layout while preferences load. */
  loading?: boolean;
  /** No saved memories: "No memories yet" with Start a chat. */
  empty?: boolean;
  className?: string;
}
