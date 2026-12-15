// Original right-facing sprites. One character = one pixel. The four team
// colours run from shadow to highlight. Uppercase colours are shared inks.
const inks = {
  X: "#111725",
  W: "#fff9df",
  I: "#c2d4dd",
  S: "#647392",
  N: "#314063",
  Y: "#ffce38",
  O: "#f68525",
  R: "#dc3e38",
  P: "#ff8992",
  B: "#8e3824",
  T: "#38f2d1",
  G: "#33975e",
  L: "#c9ee4a",
};
const pads = `
.............XXXXXXXXXX
.........XXXXaaaXXbbbbXXXX
......XXXdcccaXXXXXaaaacccXXX
....XXddccccccbXXWWXbbcddddccXX
...XddcccccbbbbbXWWXbbbccbbbbbXX
..XdccccbbbaabbbbXXbbbbbbbbWWWWXX
..XcccbbWWWWabbbccccccbbbWWIIIIIXX
.XbbbWWWWIIIXbbbcWWWWcbbbaaaabbbbX
.XWWWWIIaaaXXbbbccWWccbbXaaaabbbaX
.XIIIaaabbbXXabbccWWccbbXSSSSSSSXX
.XaaabbbbaaXXaabbcWWcbbbaXIIIIISSX
..XSSSSSSSX.XaabbWWWWbbbaXWIIIISSX
..XIIIIIISX.XaaabbbbbaaaaXWWIIIISX
..XWWIIIISX.XbbbbaaaaabbbXWWWWIIXX
...XWWIIIXX.XWIIIIIIIIIIIXISSSSXX
....XXXXX..XXbbbaaXXaabbbXXXXXX
...........XbbbaaaXXaaabbbX
..........XXXXXXXXXXXXXXXXXX`;
const ball = `
.........XXXXX
.......XXOOOOBX
.....XXOOWWIOBX
....XOOWOBBIOBX
...XOOOWIBBRBBX
..XOOWIBBBBRBX
..XOWOIBBBRBX
.XOOWBBBBBBX
.XWWOBBBBXX
.XBIWBBXX
..XXXXX`;
const glove = `
...XXXXXX
.XXWWWIISX
XWIIXXIISX
XWWWWWXSSX
XIIIIIXXSX
.XWWWWWXIX
.XIIIIIXX
..XSSSSX
...XXXX`;

const heads = {
  // To Infinity & Bijan · orbital helmet
  1: [
    "32216a 6349ba 9a78ff d8bcff",
    `
........XXXXXXXXXXX
.....XXXdddddccccbbXXX
....XddcccWWcccbbbbbbaX
...XdccWWccbbbXXXXXXXXXX
..XdccWbbbbXXXTTTTTTTTTTXX
..XccbbbXXXTTNNNNNNNNNNNTX
.XccbbbXTTNNNNNXXXXXXXXXXNX
.XcbbbXTNNNNNXXXXXWWXXXXXNX
.XcbbbXTNNNXXXXXXWWXXXWXXXNX
XXaaaaXXNNXXXTTXXXXXXWXXXXNX
XcccccbbXNNXXXTTXXXXXTTXXXNX
XcWWWccbXNNXXXXTTXXXTTXXXNX
XcWTWccbXNXXXXXXXXXXXXXXXNX
XcccccbbXNNXXXXXTTTTXXXXNX
.XbbbbbaXXNNNNXXXXXXXXNNX
..XaaabbccXXXXXXXXXXXXXX
...XXaabbbccccbbbaaaabX
.....XXIIIIIIIIIIWWWWX
.......XXXXXXXXXXXXXX`,
  ],
  // KINCAID IS A BUM · the alley raccoon
  2: [
    "5e2532 bc3a2f f66930 ffa24f",
    `
.XXXX...............XXXX
XWIIX.............XXIISX
XIPPSXX..XXXXXXX.XSPIISX
XIPPPISXXddcccbbXXPPIISX
.XSSSSbcccccWccccbSSSSX
.XSIIbcccccWWWcccbbISX
..XSbcccbbWWWWbbcccbSX
.XSSbbbbaaWWWWaaabbbbX
.XSSIIISSSSSSSSSSIIISX
XXIIIIWWWWWIIISWWWWWIX
XSIISSXWWWWWSISWWWXXSSX
XSISXXXXXXWISISWXXXXXSX
.XSSXXXYYXXSIIXXYYXXXSSX
XISSSXXWYXSWWWWXYWXXSSIX
XIIISSXXXXWWWWWXXXXSSIXX
.XWWIISIIWWWXXXXWWIIIWX
..XXWWWWWWWWXXXXWWWWWX
....XXIIIWWXWWWWXIIXX
......XXSIIXXXXIIXX
........XXXXXXXXX`,
  ],
  // rngbot1 · dice roller
  3: [
    "651e47 ba2247 f94562 ff9090",
    `
...........XXXX
..........XWYYOX
..........XYOOOX
...........XXXX
............XX
......XXXXXXXXXXXXXX
....XXddcccccccccbbbXX
...XcccccWWWWWWbbbbbaaX
..XcbbbbbbWWWWbbbbaaaaX
..XbbbbXXXXXXXXXXXXXXXBX
.XXXXXXNNNNNNNNNNNNNNNXX
XSSIIXNNXXTTXXXXXXXXTTXX
XSIWWXNNXXXTTXXXXXXTTXXX
XSIWWXNNXXXXTTXXXXTTXXXX
XSSIIXNNXXXXXXXXXXXXXXXN
.XXXXXXSSSSSSSSSSSSSSSXX
..XaaabbbXXXXXXXXXXXXXX
...XaaabbXWWXWWXWWXWWX
....XXaabXIIXIIXIIXIIX
......XXXXXXXXXXXXXXXX`,
  ],
  // Love thy Nabers · winged heart
  4: [
    "721545 cc3160 fa6584 ffa8bb",
    `
.......XXXX....XXXX
.....XXddccXXXXddccXX
....XddcccccbcccccccbX
...XdcccWWcccccccccbbbX
...XcccWWccccccccbbbbbaX
...XccWccccccccbbbbbaaaX
XX.XcbbbbbbbccbbbaaaaabX
XWXXbbbbbaabbbbaaabbbbbX
XWWXXXbbbaaWWWWaaaaWWWWX
.XWWWWXXXYYWWWWWWWWWWYYXX
..XIIWWWWXOOOOOYYOOOOOOOX
.XWWWWIIXNNXXXXXXXXXXXXX
..XIIWWXNNXXWWXXXXXXWWXX
...XIIIXNNXXXWWXXXXWWXXX
....XXIXNNXXXXXXXXXXXXNX
.....XaaXXNNNNNXXNNNNXX
......XabbXXXXXYYXXXXbX
.......XabbcccYYYYcbbX
........XXaaabbOObaXX
..........XXXXXXXXX`,
  ],
  // Zentio · red panda in a headband
  5: [
    "124455 087885 16b4ac 6ff5cb",
    `
...........XXXXX
..........XSSNNNX
.........XSSNNNXX
..XXXXX...XYYYOX..XXXXX
.XOWWWOXXXOOOOOXXXOWWWOX
XOWIIWWOOOOOOOOOOOWWIIWOX
XOWIIWOOYYYYYYYOOOOWIIWOX
.XOOWOOOOYOOOOOOOOOOWOOX
..XXccddddddddddccccccX
..XccccccccccWWWWWccccX
XXbbbbbbbbbbWWXWWWWbbbbX
XdcXXXXXXXbbWWWWXWWbbXXX
.XSSOOWWWWXXXXXXXXWWWWOX
XbbXOOWWWWOOOROOOOOWWWOOX
.XOOORRXXWWROOORWWXXRROX
.XWWORRXXXXROOORXXXXRRWX
XWWWWORRROWXXXXWOWRRRWWWX
.XWWWWWWWIIXXXXIIWWWWWWX
..XXIIIWWWWBBBBWWWWIIXX
....XXSSSIIIIIIIIIISX
......XXXXXXXXXXXXXX`,
  ],
  // Never Gonna Gibbs You Up · lightning cat
  6: [
    "124780 0976c7 31bcf4 97ebff",
    `
..XXXX.............XXXX
.XYOOOXX.........XXOOOYX
.XYBBBOXXXXXXXXXXXOBBBYX
.XYOXXYYOOOYOOOYOYYXXOYX
..XXYYOXXOOXOOOXOOXXYYX
..XYYOOOXXOXOOOXOXXOOYX
..XYOOOYYYOOOOOOOYYOOOX
.XOOOOOOYYYOOOOYYYOOOOX
.XBBXXXXXXYYOOYYYXXXXBBX
.XYYOOWWWWXXYYXXWWWWOOYX
XXYYOOXWTWXXOOXXWTWXOOYXX
.XOOOOBXXXXOOOOXXXXBOOOX
.XXOOOBXOOOYYYYOOOXBOOXX
.XYOOOBXWWWWXXXXWWXBOOYX
..XXOOWWWWWWXXXXWWWWWOX
...XOWWWWWWWBBBBWWWWWWX
....XIIWXXWWWWWWXXWIIX
.....XIIWWXXXXXXWWIIX
......XXXXXXXXXXXXXX`,
  ],
  // Cooked by Flowers · fire bloom
  7: [
    "9a2a16 e55a20 ff9925 ffdf44",
    `
.............XX
...........XXYYX...XX
.....XX...XYYOOX..XYX
.....XYXXXYYOOOYXXYYX
....XYYOOOXXXXXOOYYOX
..XXYYOXXdddddccXXOOOXX
.XYOXXddccbcccbbccXXOOYX
.XYXdcccccbbbbbccccbXOOX
..XXccbbbXXXXXXXbbbcXXOX
.XdcbXXLLLLLLLGGGXXbccXX
XddcXLLWWLLLLLLLGGGXcccbX
XccbXLLLXXLLLLLLXXGXcccbX
.XcbXLLLLXXLLLLXXGGXbbbX
.XbcXLLLWWXLLLLXWWGXccbX
.XdcXGLLLLLLLLLLLLGXcccbX
XddbbXGGLLXXXXXXGGXbcccbX
.XcbbbXXGGGLLLGGXXbbbbXX
..XXXbccXXXXXXXccbcbbX
.....XccbccccccbbXXX
......XXbbbbbbaXX
........XXXXXXX`,
  ],
  // I love land · summit golem
  8: [
    "154c3e 28784c 66b849 c0ed63",
    `
.............XXX
............XWWWX
......XX...XWWIWWX
.....XWWX.XWWWIWWWX
....XWWWWXWWIWWWIWWX
...XWIIWWWISSSWWSSIIX
...XSSIIISISSSISSSSSX
..XSSSSSSSSSSSSNNNSSSX
.XddcSSSSSNNNNNNSScccbX
.XccdddccSSSSSSccddcbbX
XbcccbcccdddcccccbbbaaX
XbbabbbbbbbccbbbbaabbbX
.XaaXXXXXXbbbbbaXXXXXX
.XSNNNXXLLLXXXXXLLLXXSX
.XSISNNXXXXXXXXXXXXNSSX
..XSSSSNNNSSSSSNNSSSSX
..XbbSSSSXXXXXXXSSSbbX
...XabbSSSSNNNSSSbbbX
....XXabbSSSSSSbaaXX
......XXXXXXXXXXXX`,
  ],
  // CashCab2 · checked taxi
  9: [
    "a6490c e68917 ffca1a fff489",
    `
.......XXXXXXXXXXX
......XWWWWWWWWWWWX
......XWXWXWXWXWXWX
......XWWWWWWWWWWWX
....XXXXXXXXXXXXXXXXX
...XdddccccccccccbbbbX
..XdcccXXXXXXXXXXXXccX
..XcccXTWWTNNNNNTWTXbcX
.XcccbXTTTNNNNNTTTNXbcX
.XbbbaXNNWNNNNNNNNNXbbX
XXcccbbXXXXXXXXXXXXbbccXX
XWXXWWXXWWXXWWXXWWXXWWXXW
.XXWWXXWWXXWWXXWWXXWWXXX
.XcccWWWWcccccccccWWWWcX
.XbccWYYWbbXXXXXbbWYYWcX
.XbbcWWWWbXIIIIIXXWWWWbX
..XXbbbaaaXXXXXXXaaabbX
..XSSIIIIIIWWWWWIIIIISSX
...XXNNNXXXXXXXXXNNNXX
.....XXX.........XXX`,
  ],
  // prateekrai · rainmaker
  10: [
    "352d77 5546ad 8985ec c2bcff",
    `
..........XXXXXXX
........XXWWWWWWIXX
....XXXXWWWWWWWWIIIXX
...XWWWWWWWWIIWWIIIIX
..XWWWWWWIIIIIIIIISSIXX
..XWWWIIIIIISSSSIIIIIIIX
.XWWIIIIISSSSSSSSSSIIIISX
XWIISSSSSSSSSSSSSSSSSIISX
XISSSSSSYYYYYSSSSSSSSSSX
.XSSSNNYYYYYNNNSSSSSNXX
..XXNNYYYYYNNNNNNNNNNNX
.XSSNYYYYYYYYNNNNNNNSISX
XISNNNNNYYYYNNNNNNNNNSSX
XSSNWWWWWYYNNNNWWWWWNNSX
.XSNNTTTTYNXXNNTTTTNNNX
..XXNNNNYNNNNNNNNNNNSX
....XSSNNNNXXXXNNNSSX
.....XXSSSNNNNNSSSXX
.......XXXXXXXXXXX
....TT......TT......TT`,
  ],
};

// Compact each hand-drawn scanline into runs. Inline symbols keep the
// bracket, comparison and scouting strip on a single copy of each sprite.
function pixels(art, x, y, palette) {
  const paths = new Map();
  art
    .trim()
    .split("\n")
    .forEach((row, j) => {
      for (const run of row.matchAll(/([a-zA-Z])\1*/g)) {
        const key = run[1];
        paths.set(
          key,
          (paths.get(key) || "") +
            "M" +
            (x + run.index) +
            " " +
            (y + j) +
            "h" +
            run[0].length +
            "v1h-" +
            run[0].length +
            "z",
        );
      }
    });
  return [...paths]
    .map(([k, d]) => `<path fill="${palette[k]}" d="${d}"/>`)
    .join("");
}

export function sprites() {
  return `<svg class="sprite-sheet" aria-hidden="true" width="0" height="0" xmlns="http://www.w3.org/2000/svg"><defs>${Object.entries(
    heads,
  )
    .map(([id, [colors, head]]) => {
      const [a, b, c, d] = colors.split(" ").map((s) => "#" + s);
      const palette = { ...inks, a, b, c, d };
      return `<symbol id="player-${id}" viewBox="0 0 38 38" shape-rendering="crispEdges">${pixels(pads, 1, 20, palette)}${pixels(head, 7, 22 - head.trim().split("\n").length, palette)}${pixels(ball, 1, 23, palette)}${pixels(glove, 0, 29, palette)}${pixels(glove, 29, 28, palette)}</symbol>`;
    })
    .join("")}</defs></svg>`;
}
export function mascot(id) {
  return `<svg class="mascot" aria-hidden="true" viewBox="0 0 38 38"><use href="#player-${heads[id] ? id : 3}"/></svg>`;
}
