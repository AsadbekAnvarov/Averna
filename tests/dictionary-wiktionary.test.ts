// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseWiktionaryEntry } from "@/lib/dictionary-core";

// Trimmed from a real `en.wiktionary.org/api/rest_v1/page/definition/resilient` answer.
const RESILIENT = {
  en: [
    {
      partOfSpeech: "Adjective",
      language: "English",
      definitions: [
        {
          definition:
            'Returning quickly to original shape after force is applied; <a rel="mw:WikiLink" href="/wiki/elastic" title="elastic">elastic</a>. \n<ol><li><span class="usage-label-sense"></span> Having the ability to absorb energy when deformed.</li></ol>',
        },
        { definition: '<span class="usage-label-sense" about="#mwt14"></span> Having the ability to absorb energy when deformed.' },
        {
          definition:
            'Returning quickly to normal after damaging events or conditions. \n\n<ol><li>Having the ability to recover from <a href="/wiki/trauma">trauma</a>.</li></ol>',
          examples: ['The economy proved <b>resilient</b> &amp; recovered.'],
        },
        { definition: "Fourth sense that is cut by the three-sense limit." },
      ],
    },
  ],
};

describe("Wiktionary fallback parser", () => {
  it("keeps plain top-level senses without HTML, links or nested sub-senses", () => {
    const entry = parseWiktionaryEntry(RESILIENT, "resilient");
    expect(entry).not.toBeNull();
    expect(entry!.headword).toBe("resilient");
    expect(entry!.pos).toBe("adjective");
    expect(entry!.senses).toHaveLength(3);
    expect(entry!.senses[0].definition).toBe("Returning quickly to original shape after force is applied; elastic.");
    expect(entry!.senses[1].definition).toBe("Having the ability to absorb energy when deformed.");
    expect(entry!.senses[2].example).toBe("The economy proved resilient & recovered.");
    for (const s of entry!.senses) {
      expect(s.definition).not.toMatch(/[<>]/);
      expect(s.translation).toBe("");
    }
  });

  it("returns null for answers without English definitions", () => {
    expect(parseWiktionaryEntry({}, "x")).toBeNull();
    expect(parseWiktionaryEntry({ en: [] }, "x")).toBeNull();
    expect(parseWiktionaryEntry({ en: [{ partOfSpeech: "Noun", definitions: [] }] }, "x")).toBeNull();
    expect(parseWiktionaryEntry(null, "x")).toBeNull();
  });

  it("drops entries that carry links or contacts after stripping tags", () => {
    const spam = { en: [{ partOfSpeech: "Noun", definitions: [{ definition: "Visit https://spam.example for more" }] }] };
    expect(parseWiktionaryEntry(spam, "spam")).toBeNull();
  });
});
