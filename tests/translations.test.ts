import { describe, expect, it } from 'vitest';
import translations from '../src/content/translations.json';

interface TranslationEntry {
  id: string;
  language: string;
  nativeName?: string;
  script: string;
  text: string;
  romanisation: string | null;
  reviewStatus: string;
}

const SCRIPT_RANGES: Record<string, RegExp> = {
  Latin: /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/,
  Cyrillic: /[\u0400-\u04FF]/,
  Greek: /[\u0370-\u03FF]/,
  Devanagari: /[\u0900-\u097F]/,
  Bengali: /[\u0980-\u09FF]/,
  Arabic: /[\u0600-\u06FF]/,
  Japanese: /[\u3040-\u30FF]/,
  Hangul: /[\uAC00-\uD7AF]/,
  Han: /[\u4E00-\u9FFF]/,
  Tamil: /[\u0B80-\u0BFF]/,
  Telugu: /[\u0C00-\u0C7F]/,
  Gujarati: /[\u0A80-\u0AFF]/,
  Kannada: /[\u0C80-\u0CFF]/,
  Malayalam: /[\u0D00-\u0D7F]/,
  Gurmukhi: /[\u0A00-\u0A7F]/,
  Odia: /[\u0B00-\u0B7F]/,
  Sinhala: /[\u0D80-\u0DFF]/,
  Thai: /[\u0E00-\u0E7F]/,
  Hebrew: /[\u0590-\u05FF]/,
  Georgian: /[\u10A0-\u10FF]/,
  Armenian: /[\u0530-\u058F]/,
  Ethiopic: /[\u1200-\u137F]/,
  Khmer: /[\u1780-\u17FF]/,
  Myanmar: /[\u1000-\u109F]/,
};

const REQUIRED_SEEDS: Array<[string, string]> = [
  ['English', 'I love you'],
  ['French', "Je t'aime"],
  ['Spanish', 'Te amo'],
  ['German', 'Ich liebe dich'],
  ['Italian', 'Ti amo'],
  ['Japanese', '愛してる'],
  ['Korean', '사랑해'],
  ['Hindi', 'मैं तुमसे प्यार करता/करती हूँ'],
  ['Bengali', 'আমি তোমাকে ভালোবাসি'],
  ['Arabic', 'أحبك'],
  ['Portuguese', 'Eu te amo'],
  ['Turkish', 'Seni seviyorum'],
  ['Chinese (Simplified)', '我爱你'],
  ['Russian', 'Я тебя люблю'],
  ['Greek', "Σ' αγαπώ"],
];

describe('translations.json', () => {
  const entries = translations as TranslationEntry[];

  it('contains at least 100 languages with unique ids', () => {
    expect(entries.length).toBeGreaterThanOrEqual(100);
    const ids = new Set(entries.map((entry) => entry.id));
    expect(ids.size).toBe(entries.length);
  });

  it('preserves all required seed phrases verbatim', () => {
    for (const [language, expectedText] of REQUIRED_SEEDS) {
      const match = entries.find((entry) => entry.language === language);
      expect(match, `Missing seed language: ${language}`).toBeDefined();
      expect(match?.text).toBe(expectedText);
    }
  });

  it('validates schema fields, unverified status, and expected Unicode script blocks', () => {
    for (const entry of entries) {
      expect(entry.id.trim().length).toBeGreaterThan(0);
      expect(entry.language.trim().length).toBeGreaterThan(0);
      expect(entry.script.trim().length).toBeGreaterThan(0);
      expect(entry.text.trim().length).toBeGreaterThan(0);
      expect(['unverified', 'verified']).toContain(entry.reviewStatus);

      const matcher = SCRIPT_RANGES[entry.script];
      expect(matcher, `Unknown script "${entry.script}" for ${entry.language}`).toBeDefined();
      expect(
        matcher?.test(entry.text),
        `Text "${entry.text}" for ${entry.language} does not match expected Unicode range for ${entry.script}`,
      ).toBe(true);
    }
  });
});
