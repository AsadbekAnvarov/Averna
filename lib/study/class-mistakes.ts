const examples = {
  inference: {
    label: "False vs Not Given",
    example: "The text says the library moved in May. It does not say why. A claim that it moved to save money is Not Given, not False.",
    routine: "Ask pairs to underline what the text proves, then circle the extra detail in the claim.",
  },
  detail_questions: {
    label: "Finding the right detail",
    example: "The bus route is 24, but the meeting time is 2:40. Match the number to the noun next to the gap.",
    routine: "Have students predict the answer type before searching for words or numbers.",
  },
  vocabulary_recall: {
    label: "Completing a gap in context",
    example: "‘A covered ___’ needs a noun. Find a word that matches both the meaning and the grammar of the line.",
    routine: "Use two short gaps; ask students to predict the word class before answering.",
  },
  spelling: {
    label: "Spelling under time pressure",
    example: "Before submitting ‘accommodation’, listen again and check the double c and double m.",
    routine: "Dictate three course words and let pairs explain what they checked.",
  },
  grammar_range: {
    label: "Grammatical accuracy",
    example: "‘The results show’, not ‘The results shows’. Find the subject before checking the verb.",
    routine: "Have pairs mark subjects and verbs in two parallel examples.",
  },
  lexical_range: {
    label: "Precise word choice",
    example: "Use ‘rose by 15 percentage points’ rather than ‘increased dramatically’ when the chart gives exact figures.",
    routine: "Ask for a more specific verb or measurement in a new example.",
  },
  word_form: {
    label: "Precise word choice",
    example: "A trip takes ‘a short time’, not ‘a small time’. Keep the phrase together when you practise it.",
    routine: "Have learners compare two collocations and use the right one in a fresh sentence.",
  },
  tenses: {
    label: "Verb forms",
    example: "‘It had risen by 2020’ gives the change before a past reference point.",
    routine: "Draw a two-date timeline before choosing the verb form.",
  },
  articles: {
    label: "Using articles",
    example: "We saw a museum. The museum was closed. The second reference is specific.",
    routine: "Practise introducing and then referring back to the same object.",
  },
  prepositions: {
    label: "Prepositions in context",
    example: "Rates fell from 45% to 40%, a decrease of five percentage points.",
    routine: "Mark the start value, end value and size of change before writing.",
  },
  coherence: {
    label: "Linking ideas clearly",
    example: "Give a reason after the claim, then use one example to support that reason.",
    routine: "Reorder three model sentences as claim, reason and example.",
  },
  task_response: {
    label: "Answering the full prompt",
    example: "A question asking for both causes and solutions needs two distinct parts.",
    routine: "Underline the action words in a prompt and map one paragraph to each.",
  },
} as const;

type Known = keyof typeof examples;
export function summarizeClassMistakes(
  events: readonly { studentId: string; errorTags: readonly string[] }[],
) {
  const learners = new Map<Known, Set<string>>();
  for (const event of events) {
    for (const raw of event.errorTags) {
      if (!Object.prototype.hasOwnProperty.call(examples, raw)) continue;
      const tag = raw as Known;
      const group = learners.get(tag) ?? new Set<string>();
      group.add(event.studentId);
      learners.set(tag, group);
    }
  }
  return Array.from(learners, ([tag, students]) => ({
    tag,
    studentCount: students.size,
    ...examples[tag],
  }))
    .filter((signal) => signal.studentCount >= 3)
    .sort((a, b) => b.studentCount - a.studentCount || a.tag.localeCompare(b.tag))
    .slice(0, 3);
}
