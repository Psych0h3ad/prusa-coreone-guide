export const authoredIntegrity = Object.freeze({
  "en": "sha256-DhQWPwS8bhaSGHvbJQ59QdMIndTpPX1bLCP/6EysaG8=",
  "cs": "sha256-0PUw5XUdR4ph9sW0yjQ6zkQlARBE/WH56+nOj+i1Taw=",
  "de": "sha256-HO2fbfKasbKCXHIscY42EwO8lqu5abe30Ht0xLtChSI="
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
