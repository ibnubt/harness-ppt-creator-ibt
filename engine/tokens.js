// Slide grid, type sizes and base colours. Every page and block reads from here, so a change applies everywhere.
// A design may override `colors` and `type` in its design.json.

const W = 13.333, H = 7.5;                 // slide, inches
const L = 0.55, R = W - 0.55, CW = R - L;  // left and right margin, content width

const GRID = {
  W, H, L, R, CW,
  top: 2.0,            // content top under a two-line title
  topSub: 2.5,         // content top when the slide has a subtitle
  bottom: 6.42,        // content bottom
  barY: 5.96, barH: 0.52,  // the takeaway bar above the footer
  gapX: 0.2, gapY: 0.14,   // gaps between cards
  pad: 0.18,           // padding inside a card, the same on all four sides
  labelRow: 0.56,      // card top to content when the card has a label
};

const COLORS = {
  navy: '0D2E6B', blue: '1565C0', ink: '17284A', body: '3F4F68', muted: '6B7A90',
  line: 'DCE6F2', soft: 'F3F7FC', tile: 'F3F6FA', white: 'FFFFFF',
};

const FONTS = { regular: 'Aptos', semibold: 'Aptos SemiBold' };

// [size, smallest size before the build reports "does not fit"], in points.
// Sized for projection: body text never goes below MIN_BODY. Too much text means fewer words, not smaller type.
const MIN_BODY = 11;
const TYPE = {
  coverTitle: [44, 28], coverKicker: [13, 11], coverSubtitle: [17, 13], coverMeta: [11, 11],
  dividerTitle: [40, 30], dividerKicker: [11, 11], dividerSubtitle: [16, 12], dividerItems: [13, 11],
  closingTitle: [60, 40], closingSubtitle: [18, 13], contact: [11, 11],
  title: [27, 21], subtitle: [14, 12], bar: [12.5, 11],
  label: [10.5, 9.5],                                   // small capitals above a card
  kpiValue: [28, 18], kpiLabel: [13, 11.5],
  tileTitle: [13, 11.5], tileText: [11.5, 10.5],        // medium tiles
  tileTitleTall: [14, 11.5], tileTextTall: [12, 10.5],  // tall tiles
  tileTitleLarge: [15, 13], tileTextLarge: [13, 11.5],  // "size": "large"
  tileShort: [12, 10.5],                                // one-line tiles
  leadText: [22, 14], leadSub: [14, 12],
  table: [12, 10.5], text: [13, 11.5],
  laneStage: [12.5, 11], laneLabel: [12.5, 11], laneCell: [11.5, 10.5],
  phaseTitle: [14, 12], phasePoint: [13, 11],
  chart: [12, 11], schedule: [12, 11],
  statValue: [44, 28], statLabel: [14, 12], statSub: [12, 11],     // stat: big numbers
  nodeHead: [16, 13], nodeTitle: [13, 11.5], nodeText: [12, 11],    // hub, tree, compare
  timeWhen: [12.5, 11], timeTitle: [13.5, 11.5], timeText: [12, 11], // timeline
};

module.exports = { GRID, COLORS, FONTS, TYPE, MIN_BODY };
