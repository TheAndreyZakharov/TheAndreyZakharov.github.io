// Folder numbers and page filenames can change on the next archive sync.
export default function certificateId(provider, title) {
  const key = (provider + "\n" + title).normalize("NFC").toLowerCase();
  const slug = key.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 72).replace(/^-|-$/g, "");
  // Keep long names and punctuation-sensitive titles such as C and C++ distinct.
  let hash = 2166136261;
  for (const char of key) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return "credential-" + slug + "-" + (hash >>> 0).toString(36);
}
