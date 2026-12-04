/* Vikram Bhat's recommendation, verbatim (build brief §3). Never edit a
   word of `text`: it is a quotation, so the original spellings
   ("Srinivas", "CI/ CD") stay. The numbers inside it are his, not ours.
   `excerpt` is the pull-quote on /on-track and must be an exact substring
   of `text`; assertExcerpt() checks that when this module loads, so a
   build with a drifted excerpt fails instead of misquoting him. */

export type Recommendation = {
  attribution: string;
  excerpt: string;
  text: string;
};

export const RECOMMENDATION: Recommendation = {
  attribution: "Vikram Bhat, Architect · managed Srinivasan directly at Granite River Labs · June 6, 2023",
  excerpt: "His expertise in setting up and managing GitHub Actions was truly impressive.",
  text: "I am pleased to write this recommendation for Srinivasan, who worked as a DevOps Engineer at Granite River Labs. Srinivasan played a crucial role in our team, specifically focusing on GitHub Actions and CI/CD pipelines. Throughout our time working together, Srinivasan consistently demonstrated a deep understanding of DevOps methodologies and a strong command over the tools and technologies involved. His expertise in setting up and managing GitHub Actions was truly impressive. Srinivas was responsible for implementing efficient CI/ CD pipelines that significantly improved our development processes and accelerated our time to market. Srinivasan consistently showed a proactive and problem-solving attitude. He was always quick to identify areas for improvement and took the initiative to propose and implement innovative solutions. His ability to optimize existing workflows and automate repetitive tasks greatly contributed to the overall efficiency and productivity of our team. Beyond technical skills, Srinivasan was an excellent team player. He effectively collaborated with various stakeholders, including developers, testers, and project managers, to ensure smooth integration and deployment processes. Srinivas was always approachable and willing to lend a helping hand to his colleagues. His strong communication skills and willingness to share knowledge were instrumental in fostering a collaborative work environment.",
};

export function assertExcerpt(rec: Recommendation = RECOMMENDATION): void {
  if (!rec.text.includes(rec.excerpt)) {
    throw new Error("RECOMMENDATION.excerpt is not an exact substring of RECOMMENDATION.text");
  }
}

assertExcerpt();
