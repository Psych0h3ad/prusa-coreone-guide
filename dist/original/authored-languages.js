export const authoredIntegrity = Object.freeze({
  "en": "sha256-rajBMdIAEcvhvF56Y7B8QeUwkvhtiwiUpOZK+p4A0n4=",
  "cs": "sha256-wWf3Nr6K5OGHhDrdsqifMj5pMTJagXOrVs5GiPfq6dg=",
  "de": "sha256-canzg7KkigZzeAIMjwKx/Gj0fLAEv/lmyHa1oi7dj6s="
});
export const originalLanguages = Object.freeze(["ja", ...Object.keys(authoredIntegrity)]);

// Preserve the full-edition preference across a visit to a Japanese-only fallback.
export function originalExitLanguage(displayed) {
 if (displayed !== 'ja') return displayed;
 try {
  const saved = localStorage.getItem('prusa-assembly-lab-language');
  if (['cs','de','en'].includes(saved) && !originalLanguages.includes(saved)) return saved;
 } catch {}
 return displayed;
}
