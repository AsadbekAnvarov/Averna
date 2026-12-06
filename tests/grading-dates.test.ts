// @vitest-environment node
import { describe, expect, it } from "vitest";
import { canonicalDate, isGapCorrect } from "@/lib/ielts/grading";

const oneWordAndNumber = { wordLimit: 1, allowNumber: true };
const noLimit = { wordLimit: undefined, allowNumber: undefined };

describe("canonicalDate", () => {
  it("folds every way of writing a day and month into one shape", () => {
    for (const s of [
      "15 October",
      "15th October",
      "15 th october",
      "15th of October",
      "the 15th of October",
      "October 15",
      "october 15th",
      "October the 15th",
      "Oct 15",
      "15 oct.",
      "October, 15th",
    ]) {
      expect(canonicalDate(s), s).toBe("15 october");
    }
    expect(canonicalDate("18th Sept 1978")).toBe("18 september 1978");
    expect(canonicalDate("March 30th, 1988")).toBe("30 march 1988");
  });

  it("leaves non-dates and misspelt months alone", () => {
    expect(canonicalDate("room 12")).toBeNull();
    expect(canonicalDate("18th septeber")).toBeNull();
    expect(canonicalDate("40 March")).toBeNull();
    expect(canonicalDate("jungle")).toBeNull();
  });
});

describe("isGapCorrect with dates (cases students reported)", () => {
  const key = ["october 15", "15 october", "october the 15th", "15th october", "the 15th"];

  it.each(["15th of october", "15 th october", "october 15th", "15th of October", "Oct 15"])("accepts %s", (given) => {
    expect(isGapCorrect(given, key, oneWordAndNumber)).toEqual({ correct: true, overLimit: false });
  });

  it("accepts a date when the key lists only one form", () => {
    expect(isGapCorrect("26th of november", ["26 November"], oneWordAndNumber).correct).toBe(true);
    expect(isGapCorrect("30 th March", ["30 march"], oneWordAndNumber).correct).toBe(true);
    expect(isGapCorrect("31th July", ["31st of july"], oneWordAndNumber).correct).toBe(true);
  });

  it("still marks a different date, or an extra/missing year, wrong", () => {
    expect(isGapCorrect("1st October", ["1 November"], noLimit).correct).toBe(false);
    expect(isGapCorrect("28 November", ["26 November"], noLimit).correct).toBe(false);
    expect(isGapCorrect("30 march 1988", ["30 march"], noLimit).correct).toBe(false);
    expect(isGapCorrect("18 september", ["18th September 1978"], noLimit).correct).toBe(false);
    expect(isGapCorrect("18th September 1978", ["18 September 1978"], noLimit).correct).toBe(true);
  });

  it("treats a bare ordinal as its number", () => {
    const k = ["13th", "13", "thirteenth"];
    expect(isGapCorrect("13 th", k, oneWordAndNumber).correct).toBe(true);
    expect(isGapCorrect("13", ["13th"], oneWordAndNumber).correct).toBe(true);
    expect(isGapCorrect("14th", k, oneWordAndNumber).correct).toBe(false);
  });

  it("does not loosen ordinary words", () => {
    expect(isGapCorrect("landmarks stories", ["landmarks"], noLimit).correct).toBe(false);
    expect(isGapCorrect("seperators", ["separators"], noLimit).correct).toBe(false);
  });
});
