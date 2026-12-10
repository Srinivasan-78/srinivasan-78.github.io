/* Education and languages, from the build brief's facts (§3) only.
   University project summaries are Srinivasan's own words, lightly edited
   for length; nothing is added (no specs, sensors or results). Only
   completed study appears here: no in-progress courses. */

export type Degree = {
  award: string;
  field: string;
  institution: string;
  university: string;
  /** Years, as stated. */
  start: string;
  end: string;
};

export const DEGREE: Degree = {
  award: "B.E.",
  field: "Electronics & Communication",
  institution: "Madras Institute of Technology",
  university: "Anna University",
  start: "2017",
  end: "2021",
};

export type UniversityProject = {
  title: string;
  /** ISO month, "YYYY-MM". */
  start: string;
  end: string;
  summary: string;
};

/* Both built at Madras Institute of Technology. Most recent first. */
export const UNIVERSITY_PROJECTS: UniversityProject[] = [
  {
    title: "Weather monitoring system using IoT with green energy",
    start: "2020-11",
    end: "2021-03",
    summary: "A device I built that monitors the weather, collects the readings and builds data from them.",
  },
  {
    title: "Wireless temperature measuring device",
    start: "2020-07",
    end: "2020-10",
    summary:
      "A device that measures temperature wirelessly, which I built during COVID to test the theory behind how such a system is set up.",
  },
];

export type LanguageLevel = "Native" | "Professional" | "Limited" | "Elementary";

export type Language = { name: string; level: LanguageLevel };

export const LANGUAGES: Language[] = [
  { name: "Tamil", level: "Native" },
  { name: "English", level: "Professional" },
  { name: "Hindi", level: "Limited" },
  { name: "Kannada", level: "Elementary" },
];
