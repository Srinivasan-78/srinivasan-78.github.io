/* The Rive contract (PROMPT.md §13): every .riv file, its artboards, state
   machine and inputs. Part A ships same-size SVG placeholders driven by the
   same input names, so Part B only drops the files into public/rive/ and
   flips `available` to true. The README documents this table. */

export const RIVE_FILES = {
  ui: {
    src: "/rive/ui.riv",
    stateMachine: "UI",
    artboards: {
      arrow: { width: 16, height: 16, inputs: { hover: "boolean" } },
      hamburger: { width: 24, height: 24, inputs: { open: "boolean" } },
    },
  },
  transition: {
    src: "/rive/transition.riv",
    stateMachine: "Wipe",
    artboards: { visor: { width: 1920, height: 1080, inputs: { cover: "boolean", reverse: "boolean" } } },
  },
  tracks: {
    src: "/rive/tracks.riv",
    stateMachine: "Track",
    artboards: { outline: { width: 160, height: 120, inputs: { round: "number" } } },
  },
  helmetIcon: {
    src: "/rive/helmet-icon.riv",
    stateMachine: "Helmet",
    artboards: { icon: { width: 64, height: 64, inputs: { color: "number" } } },
  },
  rotate: {
    src: "/rive/rotate.riv",
    stateMachine: "Rotate",
    artboards: { phone: { width: 120, height: 120, inputs: {} } },
  },
  gravel: {
    src: "/rive/gravel.riv",
    stateMachine: "Gravel",
    artboards: { car: { width: 480, height: 240, inputs: { play: "trigger" } } },
  },
} as const;

/** Part B sets this once the .riv files exist in public/rive/. */
export const RIVE_AVAILABLE = false;
