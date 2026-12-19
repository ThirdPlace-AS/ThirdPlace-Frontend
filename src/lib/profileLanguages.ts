import { LANGUAGES } from "@/fixtures";

// The languages a profile can list: the app's own list (LANGUAGES, Filtre's
// «Språk som tilbys»), Norsk first, capitalised, and «kinesisk (forenklet)»
// said «Kinesisk (mandarin)». Onboarding's Språk and Rediger profil's Språk
// pick from it (0870).
const capital = (s: string) => s.charAt(0).toLocaleUpperCase("nb") + s.slice(1);

export const PROFILE_LANGUAGES: readonly string[] = [
  "norsk",
  ...LANGUAGES.filter((l) => l !== "norsk"),
].map((l) =>
  l === "kinesisk (forenklet)" ? "Kinesisk (mandarin)" : capital(l),
);
