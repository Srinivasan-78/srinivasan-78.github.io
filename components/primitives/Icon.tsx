import {
  FiActivity,
  FiAlertCircle,
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiChevronDown,
  FiCopy,
  FiPause,
  FiPlay,
  FiStar,
  FiArrowUpRight,
  FiAward,
  FiBarChart2,
  FiBox,
  FiCheckCircle,
  FiClock,
  FiCloud,
  FiCode,
  FiCpu,
  FiDatabase,
  FiDownload,
  FiExternalLink,
  FiGitBranch,
  FiGitMerge,
  FiGlobe,
  FiHardDrive,
  FiHome,
  FiKey,
  FiLayers,
  FiLock,
  FiMail,
  FiMapPin,
  FiPackage,
  FiPhone,
  FiServer,
  FiShield,
  FiTerminal,
  FiTrendingUp,
  FiGithub,
  FiGitlab,
  FiLinkedin,
  FiMenu,
  FiVolume2,
  FiVolumeX,
  FiX,
  FiZap,
} from "react-icons/fi";

/* The one place in the design layer that knows about an icon library.

   The data modules under lib/data/ carry icon *tokens* — plain strings
   like "server" — rather than imported components, which is what keeps
   them free of React entirely. This maps a token to a glyph, and it is
   the only file that has to change if the icon set is ever swapped.

   Unknown tokens fall back to a neutral glyph rather than throwing or
   rendering nothing. A missing icon must never be able to take a page
   down, and an empty space where a glyph should be is harder to notice
   in review than the wrong glyph is. */

export const ICONS = {
  activity: FiActivity,
  alert: FiAlertCircle,
  arrowLeft: FiArrowLeft,
  arrowRight: FiArrowRight,
  check: FiCheck,
  chevronDown: FiChevronDown,
  copy: FiCopy,
  pause: FiPause,
  play: FiPlay,
  star: FiStar,
  arrowUpRight: FiArrowUpRight,
  award: FiAward,
  barChart: FiBarChart2,
  box: FiBox,
  checkCircle: FiCheckCircle,
  clock: FiClock,
  cloud: FiCloud,
  code: FiCode,
  cpu: FiCpu,
  database: FiDatabase,
  download: FiDownload,
  externalLink: FiExternalLink,
  gitBranch: FiGitBranch,
  github: FiGithub,
  gitlab: FiGitlab,
  gitMerge: FiGitMerge,
  globe: FiGlobe,
  hardDrive: FiHardDrive,
  home: FiHome,
  key: FiKey,
  layers: FiLayers,
  linkedin: FiLinkedin,
  lock: FiLock,
  menu: FiMenu,
  mail: FiMail,
  mapPin: FiMapPin,
  package: FiPackage,
  phone: FiPhone,
  server: FiServer,
  shield: FiShield,
  terminal: FiTerminal,
  trendingUp: FiTrendingUp,
  volume: FiVolume2,
  volumeOff: FiVolumeX,
  x: FiX,
  zap: FiZap,
} as const;

export type IconToken = keyof typeof ICONS;

type IconProps = {
  name: string;
  className?: string;
  /** The one icon scale (PROMPT.md §7 tell 3): 16, 20 or 24 px, 1.5 px stroke. */
  size?: 16 | 20 | 24;
};

export default function Icon({ name, className, size = 20 }: IconProps) {
  const Glyph = (ICONS as Record<string, typeof FiBox | undefined>)[name] ?? FiBox;
  /* Decorative throughout: every icon on this site sits next to a text
     label (or inside a control with an aria-label) that already says the
     thing. None of them should reach a screen reader. */
  return <Glyph className={className} size={size} strokeWidth={1.5} aria-hidden="true" />;
}
