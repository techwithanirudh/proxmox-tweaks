"""Inter for the lite style, taught the userscript's wording.

The lite style cannot change Proxmox's text, but the font that draws it can. This copies
the Inter the lite style embeds and adds two OpenType features, which CSS turns on only
where the userscript rewrites text:

- ss19, sentence case: a capital that starts a word after the first goes lower case,
  unless the word holds another capital, a digit, or inner punctuation, or is a name.
  This is wording.ts's sentence(), as contextual substitutions.
- ss20, renames: each phrase wording.ts (and the table plans) rename collapses into one
  placeholder glyph, which then expands into the new phrase.
- ss18, values: the same for the values key-value.ts rewords, only where the phrase
  stands alone, not inside a longer word or number.
- ss17, cells: the same for the table cells the userscript's table plans reword. A cell of one
  space (kept with white-space: pre) reads as a dimmed dash.
  A firewall rule's action gets the userscript's status dot before it.
- ss16, directions: the firewall's in and out, for that one column.
- ss10, schedules: a backup job's schedule in words. ss09, next run: its date without the
  year and seconds, the month by name.
- ss15, any: an empty firewall address or protocol cell reads Any.
- Colour: the userscript writes Yes in the text colour and No and an empty cell's dash dimmed,
  whatever the column's colour. The cells' Yes, No and dash are drawn as colour glyphs (COLR),
  in palette 0 for light and palette 1 for dark, which the lite style picks with font-palette.
- ss04, nodes: the datacenter's nodes table writes ID 0 as a dash and no support level as
  "No subscription".
- ss11, uptime: a guest's "(Uptime: 09:12:57)" as "09:12:57", the style writing the label.
- ss12, summaries: the names on a summary's tiles, the repository warning without the good
  news before it, an uptime without its brackets, and a space after a load average's commas.
- ss13, task status: a coloured dot before OK, an error and warnings, which go red and amber.
- ss14, interface types: the node's Network type column, reworded, with the userscript's
  icon for the type drawn far to the left of the word, in front of the interface's name.
- cv91 and cv92, waits: a mask's "Loading..." or "Please wait..." goes (cv91, where the style
  draws the ring itself) or becomes the userscript's ring (cv92), a COLRv1 glyph that turns
  once round as a hidden SPIN axis goes from 0 to 1, which the style animates.
- cv93, quick search: a result's type as the userscript names it, "lxc" as "Container".
- cv94, a guest's ID: digits that are all of their run go dimmed. In a right-to-left line the
  "100" of "100 (web)" is such a run.

Chrome on a Mac draws a font that holds colour glyphs without the system's stroke weight, so
all of its text comes out a tenth lighter. The colours therefore live in a font of their own,
for the few places that need them (lite/_wording.scss's tinted). There "ruby" turns every glyph
without a colour into .notdef, so Chrome draws those letters from the plain font, and the
coloured letters are cut a little heavier to match them.

Run it after changing wording.ts, with fontTools and brotli installed:

    python3 tools/lite-font.py

It writes src/styles/lite/inter-lite.woff2, inter-tint.woff2 and inter-low.woff2, which build.ts
embeds in the lite style. The last holds only digits, drawn one row of the resource tree lower
than their line: there a guest's ID and its name are two lines of one text, side by side.
"""

import copy
import math
import re
from pathlib import Path

from fontTools.colorLib.builder import buildCOLR, buildCPAL
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.misc.transform import Transform
from fontTools.ttLib import TTFont
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.filterPen import DecomposingFilterPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.svgLib.path import parse_path
from fontTools.ttLib.tables import otTables as ot
from fontTools.ttLib.tables._f_v_a_r import Axis
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.varLib.builder import buildVarData, buildVarRegionList, buildVarStore

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"
TARGET = ROOT / "src/styles/lite/inter-lite.woff2"
TINTED = ROOT / "src/styles/lite/inter-tint.woff2"
LOW = ROOT / "src/styles/lite/inter-low.woff2"
# How far down its digits are, in ems: a 34px row at 12px (lite/_tree.scss).
DROP = 34 / 12
# The weight that draws a coloured letter as dark as a Mac draws the plain font's 400.
HEAVY = 460
# The palette entry that stands for the text's own colour.
OWN = 0xFFFF
WORDING = (ROOT / "src/scripts/lib/wording.ts").read_text()

# Words the userscript renames in tables and menus outside wording.ts.
EXTRA = {
    "Path/Target": "Path or target",
    "Maximal Workers/bulk-action": "Workers per bulk action",
    # sentence() drops the colon after a leading "Create".
    "Create: ": "Create ",
    # The container wizard's title, which dialogs/titles.ts sets to "Create container".
    "LXC Container": "Container",
    # The login window, which shell/login.ts rewords.
    "Proxmox VE Login": "Log in",
    "Save User name": "Remember user name",
    "Login": "Log in",
    # The system log's choice, which log/bar.ts draws as tabs.
    "Live Mode": "Live",
    "Select Timespan": "Time span",
}
KEY_VALUE = (ROOT / "src/scripts/tables/key-value.ts").read_text()
# The summary pages' names and notes, for ss12. An empty string hides the phrase.
SUMMARY = {
    "CPU usage": "CPU",
    "RAM usage": "Memory",
    "Memory usage": "Memory",
    "Host memory usage": "Host memory",
    "HA State": "HA state",
    "Status": "Health",
    "Virtual Machines": "Virtual machines",
    "LXC Container": "Containers",
    "SWAP usage": "Swap",
    "/ HD space": "Root disk",
    "Bootdisk size": "Boot disk",
    "(Uptime: ": "",
    "(": "",
    ")": "",
    "Proxmox VE updates ": "",
    "Non production-ready repository enabled!": "Non production-ready repository",
    # The datacenter's health, as summary/datacenter.ts words it.
    "Standalone node - no cluster defined": "standalone node",
    "Cluster: ": "cluster ",
    ", Quorate: Yes": "",
    ", Quorate: No": "",
}
# The summary's time range, as summary/range-bar.ts names it, for ss06.
RANGES = {w: f"Last {w.lower()}" for w in ("Hour", "Day", "Week", "Month", "Year")}
# The datacenter's nodes table, for ss04: a standalone node's ID 0 and no support level, as
# summary/datacenter.ts writes them.
NODECELLS = {"0": "\u2013", "-": "No subscription"}
# A size of nothing, which blocks.ts writes as a bare "0", for ss12: only a whole value.
ZEROS = {"0 B": "0"}
# A dialog's main button, which dialogs/footer.ts renames, for cv90: only the whole word.
FOOTER = {"OK": "Save", "Finish": "Create"}
# A quick search result's type and its empty list, for cv93, as shell/search.ts names them.
KINDS = {
    "lxc": "Container",
    "network": "Network",
    "node": "Node",
    "none": "No matches",
    "pool": "Pool",
    "qemu": "VM",
    "sdn": "Network",
    "storage": "Storage",
    "zone": "Network",
}
# The most digits a guest's ID has.
ID_DIGITS = 9
# A mask's wait, which the userscript shows as a spinning ring with no words: cv91 drops the
# words where the style draws the ring itself, cv92 turns them into the ring, which turns as
# the SPIN axis goes from 0 to 1 (lite/_loading.scss animates it).
WAITS = ["Loading...", "Please wait..."]
RING, RING_LINE = 24, 24  # px: the ring's box, and the line the style sets it on
# The value rewrite key-value.ts does with a regular expression.
VALUE_EXTRA = {"1 sockets": "1 socket", "1 cores": "1 core"}
# Table cells the userscript's table plans reword (tables/plans/*.ts), for ss17: only a phrase
# that stands alone, so a name or a sentence that holds one keeps it.
CELLS = {
    "NOW": "Now",
    "You are here!": "You are here",
    "never": "Never",
    "true": "Yes",
    "false": "No",
    "-- All --": "All guests",
    "Fallback from storage config": "Set by the storage",
    "ACCEPT": "Accept",
    "DROP": "Drop",
    "REJECT": "Reject",
    "Network Device": "Network device",
    "Linux Bridge": "Linux bridge",
    "Linux Bond": "Linux bond",
    "Linux VLAN": "Linux VLAN",
    "OVS Bridge": "OVS bridge",
    # A guest's type, as tables/names.ts names it.
    "LXC Container": "Container",
    "Virtual Machine": "VM",
    # Ext fills an empty cell with a no-break space; the userscript writes a dash.
    "\u00a0": "–",
    # Stock words kept, so they take their colour.
    "Yes": "Yes",
    "No": "No",
}
# The palette's entries, in order: theme tokens, read from theme/_tokens.scss for light (palette
# 0) and dark (palette 1).
TOKENS = [
    "text",
    "subtle",
    "success",
    "danger",
    "text-danger",
    "warning",
    "text-warning",
    "interact",
]
TEXT, SUBTLE, SUCCESS, DANGER, TEXT_DANGER, WARNING, TEXT_WARNING, INTERACT = range(len(TOKENS))
# The cells' words drawn in a colour of their own.
COLOURED = {"Yes": TEXT, "No": SUBTLE, "–": SUBTLE}
# The cells' words with a status dot before them: a firewall rule's action.
DOTTED = {"Accept": SUCCESS, "Drop": DANGER, "Reject": WARNING}
# A task's status, for ss13 on the Tasks page's status column: a dot before it, green for OK;
# an error loses Ext's "Error: " and goes red, dot and words; warnings go amber.
DOT, DOT_GAP = 6, 8  # px
# Proxmox writes "WARNINGS: 2" itself and gives its tables "Warning: 2".
WARNED = {"pt.warnings": "WARNINGS", "pt.warning": "Warning"}
# The breadcrumb's status dot, as shell/title-bar.ts draws it 10px after the page's name, for
# ss01 to ss03 and ss05 on the title: its brackets or quotes go, the closing one a dot, grey for
# stopped, green for running or online, amber for paused, red for offline.
CRUMB_GAP = 10  # px
CRUMBS = {"ss01": INTERACT, "ss02": SUCCESS, "ss03": WARNING, "ss05": DANGER}
# Backup jobs, as tables/values.ts's schedule() words them, for ss10 on the Schedule column:
# "sun 01:00" reads "Sunday at 01:00", "mon..fri 1:00" "Mon to Fri at 01:00", a bare time or
# mon..sun "Daily at", and "*/30" "Every 30 minutes".
DAYS = {
    "mon": "Monday",
    "tue": "Tuesday",
    "wed": "Wednesday",
    "thu": "Thursday",
    "fri": "Friday",
    "sat": "Saturday",
    "sun": "Sunday",
}
# And the next run, for ss09 on its column: "2026-12-27 06:30:00" reads "Dec 27 06:30".
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
# The firewall's empty address and protocol cells read Any, for ss15 on those columns.
ANY = {"\u00a0": "Any"}
# The firewall's direction, for ss16 on that column alone: a bare "in" elsewhere is a word.
DIRECTIONS = {"in": "In", "out": "Out", "group": "Group"}
# The node's interface types, for ss14 on the Network page's type column: the userscript puts
# a tree before a bridge, bond or VLAN and two arrows before anything else. CSS cannot tell the
# rows apart, so the type's own words draw the icon, ICON_SHIFT to their left, where the name
# column's text starts (the type column starts 170px in, and both pad their text).
TREE, ARROWS = "tree-structure", "arrows-left-right"
TYPES = {
    "Network Device": (ARROWS, "Network device"),
    "Linux Bridge": (TREE, "Linux bridge"),
    "Linux Bond": (TREE, "Linux bond"),
    "Linux VLAN": (TREE, "Linux VLAN"),
    "OVS Bridge": (TREE, "OVS bridge"),
    "OVS Bond": (TREE, "OVS bond"),
    "OVS Port": (ARROWS, "OVS port"),
    "OVS IntPort": (ARROWS, "OVS IntPort"),
    "Alias": (ARROWS, "Alias"),
    "Unknown": (ARROWS, "Unknown"),
}
ICON_SHIFT = 170 - 20 + 12  # px from the name's icon to the type's first letter
ICON_SIZE = 16  # px
FONT_SIZE = 14  # px, the size table cells are set in
ICONS = ROOT / "node_modules/@phosphor-icons/core/assets/regular"
# Longest context a capital is checked against, in characters after it.
REACH = 16


def between(start, end):
    at = WORDING.index(start) + len(start)
    return WORDING[at : WORDING.index(end, at)]


def names():
    # "Hard" stays capital in the userscript only so a title it builds itself can read
    # "Add hard disk"; the lite style sees Ext's "Add: Hard Disk", where it must go lower case.
    found = re.findall(r'"([^"]+)"', between("const NAMES = new Set([", "]);"))
    return [n for n in found if n != "Hard"]


def renaming():
    body = between("const RENAME: Record<string, string> = {", "\n};")
    pattern = r'^\s*(?:"(?P<q>[^"]+)"|(?P<b>[A-Za-z_]\w*)):\s*"(?P<v>[^"]+)"'
    pairs = {m["q"] or m["b"]: m["v"] for m in re.finditer(pattern, body, re.M | re.S)}
    pairs.update(EXTRA)
    return pairs


def renames():
    return {k: v for k, v in renaming().items() if k != v}


def values():
    at = KEY_VALUE.index("const WORDING: Record<string, string> = {")
    body = KEY_VALUE[at : KEY_VALUE.index("\n};", at)]
    pattern = r'^\s*(?:"(?P<q>[^"]+)"|(?P<b>[A-Za-z_]\w*)):\s*"(?P<v>[^"]+)"'
    pairs = {m["q"] or m["b"]: m["v"] for m in re.finditer(pattern, body, re.M)}
    pairs.update(VALUE_EXTRA)
    return pairs


def merge(font, fea):
    """Adds the features in fea to the font's own GSUB, keeping Inter's features."""
    scratch = TTFont()
    scratch.setGlyphOrder(font.getGlyphOrder())
    addOpenTypeFeaturesFromString(
        scratch, "languagesystem DFLT dflt;\nlanguagesystem latn dflt;\n" + fea, tables=["GSUB"]
    )
    ours = font["GSUB"].table
    theirs = scratch["GSUB"].table
    # Ours run first, before Inter's contextual forms change the glyphs a phrase is made of:
    # lookups apply in list order, so they go to the front and Inter's indices move up.
    shift = len(theirs.LookupList.Lookup)
    for lookup in ours.LookupList.Lookup:
        for sub in lookup.SubTable:
            for rule in chain_rules(sub):
                for record in rule.SubstLookupRecord:
                    record.LookupListIndex += shift
    for record in ours.FeatureList.FeatureRecord:
        record.Feature.LookupListIndex = [i + shift for i in record.Feature.LookupListIndex]
    variations = getattr(ours, "FeatureVariations", None)
    for variation in variations.FeatureVariationRecord if variations else []:
        for sub in variation.FeatureTableSubstitution.SubstitutionRecord:
            sub.Feature.LookupListIndex = [i + shift for i in sub.Feature.LookupListIndex]
    ours.LookupList.Lookup = theirs.LookupList.Lookup + ours.LookupList.Lookup
    ours.LookupList.LookupCount = len(ours.LookupList.Lookup)
    first = len(ours.FeatureList.FeatureRecord)
    for record in theirs.FeatureList.FeatureRecord:
        if record.FeatureTag in {r.FeatureTag for r in ours.FeatureList.FeatureRecord}:
            continue
        ours.FeatureList.FeatureRecord.append(record)
    ours.FeatureList.FeatureCount = len(ours.FeatureList.FeatureRecord)
    added = list(range(first, ours.FeatureList.FeatureCount))
    for script in ours.ScriptList.ScriptRecord:
        systems = [script.Script.DefaultLangSys] + [r.LangSys for r in script.Script.LangSysRecord]
        for system in filter(None, systems):
            system.FeatureIndex = list(system.FeatureIndex) + added
            system.FeatureCount = len(system.FeatureIndex)


def missing(font, kept):
    """ruby: every glyph but the kept ones becomes .notdef, after all the other features."""
    gone = ot.SingleSubst()
    gone.mapping = {g: ".notdef" for g in font.getGlyphOrder() if g != ".notdef" and g not in kept}
    lookup = ot.Lookup()
    lookup.LookupType, lookup.LookupFlag, lookup.SubTable, lookup.SubTableCount = 1, 0, [gone], 1
    table = font["GSUB"].table
    table.LookupList.Lookup.append(lookup)
    table.LookupList.LookupCount = len(table.LookupList.Lookup)
    record = ot.FeatureRecord()
    record.FeatureTag, record.Feature = "ruby", ot.Feature()
    record.Feature.FeatureParams = None
    record.Feature.LookupListIndex = [table.LookupList.LookupCount - 1]
    record.Feature.LookupCount = 1
    table.FeatureList.FeatureRecord.append(record)
    table.FeatureList.FeatureCount = len(table.FeatureList.FeatureRecord)
    for script in table.ScriptList.ScriptRecord:
        systems = [script.Script.DefaultLangSys] + [r.LangSys for r in script.Script.LangSysRecord]
        for system in filter(None, systems):
            system.FeatureIndex = [*system.FeatureIndex, table.FeatureList.FeatureCount - 1]
            system.FeatureCount = len(system.FeatureIndex)


def chain_rules(sub):
    """The rules of a contextual subtable that point at other lookups."""
    if hasattr(sub, "ExtSubTable"):
        sub = sub.ExtSubTable
    if getattr(sub, "Format", None) == 3 and hasattr(sub, "SubstLookupRecord"):
        return [sub]
    rules = []
    for name in ("ChainSubRuleSet", "ChainSubClassSet", "SubRuleSet", "SubClassSet"):
        for ruleset in getattr(sub, name, None) or []:
            if ruleset is None:
                continue
            for attr in ("ChainSubRule", "ChainSubClassRule", "SubRule", "SubClassRule"):
                rules += getattr(ruleset, attr, None) or []
    return rules


def srgb(oklch):
    """An oklch() colour as sRGB in 0..1, through OKLab's own matrices."""
    lightness, chroma, hue = (float(n) for n in re.findall(r"[\d.]+", oklch)[:3])
    a = chroma * math.cos(math.radians(hue))
    b = chroma * math.sin(math.radians(hue))
    l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (lightness - 0.0894841775 * a - 1.2914855480 * b) ** 3
    linear = (
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    )

    def encode(v):
        v = min(max(v, 0.0), 1.0)
        return 12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055

    return (*(encode(v) for v in linear), 1.0)


def palettes():
    """The light and dark palettes: each mode's TOKENS, from its mixin in _tokens.scss."""
    tokens = (ROOT / "src/styles/theme/_tokens.scss").read_text()
    found = []
    for mode in ("light", "dark"):
        at = tokens.index(f"@mixin {mode} {{")
        body = tokens[at : tokens.index("\n}", at)]
        found.append([srgb(re.search(rf"--{t}: (oklch\([^)]*\));", body)[1]) for t in TOKENS])
    return found


def dot(font):
    """A DOT-wide disc on the middle of a cell's line, with DOT_GAP after it."""
    unit = font["head"].unitsPerEm / FONT_SIZE
    ascent, descent = font["hhea"].ascent, -font["hhea"].descent
    r, cy = DOT * unit / 2, (ascent - descent) / 2
    k = 0.5523 * r
    pen = TTGlyphPen(font.getGlyphSet())
    flat = Cu2QuPen(pen, max_err=1)
    flat.moveTo((2 * r, cy))
    flat.curveTo((2 * r, cy + k), (r + k, cy + r), (r, cy + r))
    flat.curveTo((r - k, cy + r), (0, cy + k), (0, cy))
    flat.curveTo((0, cy - k), (r - k, cy - r), (r, cy - r))
    flat.curveTo((r + k, cy - r), (2 * r, cy - k), (2 * r, cy))
    flat.closePath()
    return pen.glyph(), round((DOT + DOT_GAP) * unit)


def icon(font, name):
    """A Phosphor icon as a glyph with no advance, drawn ICON_SHIFT to the left of where it
    sits and centred on the middle of a table cell's 21px line."""
    upm = font["head"].unitsPerEm
    unit = upm / FONT_SIZE
    scale = ICON_SIZE * unit / 256
    ascent, descent = font["hhea"].ascent, -font["hhea"].descent
    # The line's middle, above the baseline: half-leading puts the content area in the middle.
    middle = (ascent - descent) / 2
    top = middle + ICON_SIZE * unit / 2
    svg = (ICONS / f"{name}.svg").read_text()
    pen = TTGlyphPen(font.getGlyphSet())
    flat = Cu2QuPen(pen, max_err=1, reverse_direction=True)
    moved = TransformPen(flat, (scale, 0, 0, -scale, -ICON_SHIFT * unit, top))
    for d in re.findall(r' d="([^"]+)"', svg):
        parse_path(d, moved)
    return pen.glyph()


def spinner(font):
    """cv92's ring: a faint track and an arc that the SPIN axis turns once round, both in the
    subtle colour, RING px across at the 14px a mask's words are set in. It adds the axis, and
    returns the glyph's COLRv1 paint, its clip box and the variations the paint reads."""
    unit = font["head"].unitsPerEm / FONT_SIZE
    ascent, descent = font["hhea"].ascent / unit, -font["hhea"].descent / unit
    # Half-leading puts the content area in the middle of the line: the ring's centre is the
    # line's middle, above the baseline.
    baseline = (RING_LINE - ascent - descent) / 2 + ascent
    cy = (baseline - RING_LINE / 2) * unit
    half = RING / 2

    def outline(d):
        pen = TTGlyphPen(font.getGlyphSet())
        flat = Cu2QuPen(pen, max_err=1, reverse_direction=True)
        parse_path(d, TransformPen(flat, (unit, 0, 0, -unit, 0, cy + half * unit)))
        return pen.glyph()

    def at(r, degrees):
        a = math.radians(degrees)
        return f"{half + r * math.cos(a):.3f} {half + r * math.sin(a):.3f}"

    r, w = 9.5, 1
    track = (
        f"M {at(r + w, 0)} A {r + w} {r + w} 0 1 0 {at(r + w, 180)} A {r + w} {r + w} 0 1 0 {at(r + w, 0)} Z "
        f"M {at(r - w, 0)} A {r - w} {r - w} 0 1 1 {at(r - w, 180)} A {r - w} {r - w} 0 1 1 {at(r - w, 0)} Z"
    )
    start, end = -90, 30
    arc = (
        f"M {at(r + w, start)} A {r + w} {r + w} 0 0 1 {at(r + w, end)} A {w} {w} 0 0 1 {at(r - w, end)} "
        f"A {r - w} {r - w} 0 0 0 {at(r - w, start)} A {w} {w} 0 0 1 {at(r + w, start)} Z"
    )
    advance = round(RING * unit)
    for name, d in (("pt.ring", track), ("pt.arc", arc)):
        shape = outline(d)
        shape.recalcBounds(font["glyf"])
        font.setGlyphOrder(font.getGlyphOrder() + [name])
        font["glyf"].glyphs[name] = shape
        font["hmtx"].metrics[name] = (advance, shape.xMin)
        font["gvar"].variations[name] = []
    base = Glyph()
    base.numberOfContours = -1
    part = GlyphComponent()
    part.glyphName, part.x, part.y, part.flags = "pt.ring", 0, 0, 0
    base.components = [part]
    font.setGlyphOrder(font.getGlyphOrder() + ["pt.spin"])
    font["glyf"].glyphs["pt.spin"] = base
    base.recalcBounds(font["glyf"])
    font["hmtx"].metrics["pt.spin"] = (advance, base.xMin)
    font["gvar"].variations["pt.spin"] = []

    # The axis, hidden from font pickers, and the regions every variation store already holds,
    # which now name it too.
    axis = Axis()
    axis.axisTag, axis.minValue, axis.defaultValue, axis.maxValue, axis.flags = "SPIN", 0, 0, 1, 1
    axis.axisNameID = font["name"].addMultilingualName({"en": "Spin"}, ttFont=font, minNameID=256)
    font["fvar"].axes.append(axis)
    for instance in font["fvar"].instances:
        instance.coordinates["SPIN"] = 0
    font["avar"].segments["SPIN"] = {-1.0: -1.0, 0.0: 0.0, 1.0: 1.0}
    for store in (font["GDEF"].table.VarStore, font["MVAR"].table.VarStore):
        for region in store.VarRegionList.Region:
            still = ot.VarRegionAxis()
            still.StartCoord = still.PeakCoord = still.EndCoord = 0
            region.VarRegionAxis.append(still)
        store.VarRegionList.RegionAxisCount = len(font["fvar"].axes)
    tags = [a.axisTag for a in font["fvar"].axes]
    # A turn is two half turns, the most one rotation's angle can vary by; clockwise is negative.
    # The rotation reads three variations, its angle and centre: only the angle moves.
    store = buildVarStore(
        buildVarRegionList([{"SPIN": (0, 1, 1)}], tags), [buildVarData([0], [[-16384], [0], [0]])]
    )
    centre = {"centerX": round(half * unit), "centerY": round(cy)}
    solid = lambda alpha: {"Format": ot.PaintFormat.PaintSolid, "PaletteIndex": SUBTLE, "Alpha": alpha}
    turn = lambda paint: {
        "Format": ot.PaintFormat.PaintVarRotateAroundCenter, "Paint": paint, "angle": 0, **centre, "VarIndexBase": 0,
    }
    paint = {
        "Format": ot.PaintFormat.PaintColrLayers,
        "Layers": [
            {"Format": ot.PaintFormat.PaintGlyph, "Glyph": "pt.ring", "Paint": solid(0.1)},
            turn(turn({"Format": ot.PaintFormat.PaintGlyph, "Glyph": "pt.arc", "Paint": solid(1.0)})),
        ],
    }
    ring = font["glyf"].glyphs["pt.ring"]
    clip = (ring.xMin, ring.yMin, ring.xMax, ring.yMax)
    return paint, clip, store


def schedules(glyph, seq):
    """ss10 and ss09: a backup job's schedule and next run, worded as the userscript does."""
    space, colon, hyphen = glyph[" "], glyph[":"], glyph["-"]
    digits = [glyph[str(d)] for d in range(10)]
    zero = glyph["0"]
    days = [f"pt.day.{d}" for d in DAYS]
    every = sorted(set(glyph.values()) - {space}) + [space, "pt.none", "pt.to", "pt.daily", *days]
    return [
        f"@DAY = [{' '.join(days)}];",
        f"@ANY = [{' '.join(every)}];",
        f"@DG = [{' '.join(digits)}];",
        "lookup DAYNAMES {",
        *(f"  sub {seq(d)} by pt.day.{d};" for d in DAYS),
        f"  sub {glyph['.']} {glyph['.']} by pt.to;",
        "} DAYNAMES;",
        "lookup EVERYDAY {",
        "  sub pt.day.mon pt.to pt.day.sun by pt.daily;",
        "} EVERYDAY;",
        "lookup FULL {",
        *(f"  sub pt.day.{d} by {seq(n + ' at')};" for d, n in DAYS.items()),
        "} FULL;",
        "lookup SHORTAT {",
        *(f"  sub pt.day.{d} by {seq(n[:3] + ' at')};" for d, n in DAYS.items()),
        "} SHORTAT;",
        "lookup SHORT {",
        *(f"  sub pt.day.{d} by {seq(n[:3])};" for d, n in DAYS.items()),
        "} SHORT;",
        "lookup WORDS {",
        f"  sub pt.to by {seq(' to ')};",
        f"  sub pt.daily by {seq('Daily at')};",
        f"  sub {glyph[',']} by {glyph[',']} {space};",
        f"  sub {glyph['*']} by {seq('Every ')};",
        f"  sub {glyph['/']} by pt.none;",
        "} WORDS;",
        "lookup LEAD {",
        *(f"  sub {d} by {seq('Daily at ')} {d};" for d in digits),
        "} LEAD;",
        "lookup LEAD0 {",
        *(f"  sub {d} by {seq('Daily at ')} {zero} {d};" for d in digits),
        "} LEAD0;",
        "lookup PAD {",
        *(f"  sub {d} by {zero} {d};" for d in digits),
        "} PAD;",
        "lookup MINUTES {",
        *(f"  sub {d} by {d} {seq(' minutes')};" for d in digits),
        "} MINUTES;",
        # A lookup's "ignore" ends its work on that glyph, so each test is a lookup of its own,
        # and lookups run in the order they are written, whatever order a feature lists them.
        "lookup LONEDAY {",
        f"  ignore sub @ANY @DAY' {space};",
        f"  sub @DAY' lookup FULL {space};",
        "} LONEDAY;",
        "lookup DAYLIST {",
        f"  sub @DAY' lookup SHORTAT {space};",
        "  sub @DAY' lookup SHORT;",
        "  sub [pt.to pt.daily]' lookup WORDS;",
        f"  sub {glyph[',']}' lookup WORDS;",
        "} DAYLIST;",
        "lookup EVERYMIN {",
        f"  ignore sub {glyph['*']} {glyph['/']} @DG' @DG;",
        f"  sub {glyph['*']} {glyph['/']} @DG' lookup MINUTES;",
        f"  sub {glyph['*']} {glyph['/']} @DG @DG' lookup MINUTES;",
        "} EVERYMIN;",
        "lookup SLASH {",
        f"  sub {glyph['*']} {glyph['/']}' lookup WORDS;",
        "} SLASH;",
        "lookup EVERY {",
        f"  ignore sub @ANY {glyph['*']}';",
        f"  sub {glyph['*']}' lookup WORDS;",
        "} EVERY;",
        "lookup HOUR {",
        f"  sub {space} @DG' lookup PAD {colon};",
        "} HOUR;",
        "lookup BARE {",
        "  ignore sub @ANY @DG';",
        f"  sub @DG' lookup LEAD0 {colon};",
        "  sub @DG' lookup LEAD;",
        "} BARE;",
        "feature ss10 { lookup DAYNAMES; lookup EVERYDAY; lookup LONEDAY; lookup DAYLIST;"
        " lookup EVERYMIN; lookup SLASH; lookup EVERY; lookup HOUR; lookup BARE; } ss10;",
        "lookup GONE {",
        f"  sub [{' '.join(digits)} {hyphen} {colon}] by pt.none;",
        "} GONE;",
        "lookup GAP {",
        f"  sub {hyphen} by {space};",
        "} GAP;",
        "lookup MONTH {",
        *(f"  sub {seq(f'{m:02d}')} by pt.month{m};" for m in range(1, 13)),
        "} MONTH;",
        "lookup NEXTRUN {",
        "  sub"
        + " @DG' lookup GONE" * 4
        + f" {hyphen}' lookup GONE @DG @DG {hyphen};",
        "} NEXTRUN;",
        "lookup SECONDS {",
        f"  sub {colon} @DG @DG {colon}' lookup GONE @DG' lookup GONE @DG' lookup GONE;",
        "} SECONDS;",
        "lookup NEXTMONTH {",
        f"  sub pt.none [{zero} {glyph['1']}]' lookup MONTH @DG' {hyphen};",
        "} NEXTMONTH;",
        "lookup NEXTGAP {",
        f"  sub [{' '.join(f'pt.month{m}' for m in range(1, 13))}] {hyphen}' lookup GAP;",
        "} NEXTGAP;",
        "lookup MONTHNAME {",
        *(f"  sub pt.month{m} by {seq(n)};" for m, n in enumerate(MONTHS, 1)),
        "} MONTHNAME;",
        "feature ss09 { lookup NEXTRUN; lookup SECONDS; lookup NEXTMONTH; lookup NEXTGAP;"
        " lookup MONTHNAME; } ss09;",
        # A snapshot's date: the same, keeping its seconds.
        "feature ss08 { lookup NEXTRUN; lookup NEXTMONTH; lookup NEXTGAP; lookup MONTHNAME; } ss08;",
    ]


def low():
    font = instantiateVariableFont(TTFont(SOURCE), {"wght": 400})
    options = Options()
    options.layout_features = []
    options.notdef_outline = False
    # The digits of one width, which the font has as a feature.
    tabular = {}
    gsub = font["GSUB"].table
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag == "tnum":
            for index in record.Feature.LookupListIndex:
                for sub in gsub.LookupList.Lookup[index].SubTable:
                    tabular.update(getattr(sub, "ExtSubTable", sub).mapping)
    for table in font["cmap"].tables:
        for d in map(ord, "0123456789"):
            if d in table.cmap:
                table.cmap[d] = tabular.get(table.cmap[d], table.cmap[d])
    subset = Subsetter(options)
    subset.populate(text="0123456789")
    subset.subset(font)
    glyphs = font.getGlyphSet()
    down = Transform(1, 0, 0, 1, 0, -round(DROP * font["head"].unitsPerEm))
    moved = {}
    for name in font.getBestCmap().values():
        pen = TTGlyphPen(None)
        glyphs[name].draw(TransformPen(DecomposingFilterPen(pen, glyphs), down))
        moved[name] = pen.glyph()
    font["glyf"].glyphs.update(moved)
    font.flavor = "woff2"
    font.save(LOW)
    print(f"{LOW.relative_to(ROOT)}: {LOW.stat().st_size} bytes")


def main():
    low()
    font = TTFont(SOURCE)
    font.ensureDecompiled()
    cmap = font.getBestCmap()
    glyph = {chr(c): n for c, n in cmap.items()}

    def seq(text):
        return " ".join(glyph[c] for c in text)

    def primed(text):
        return " ".join(glyph[c] + "'" for c in text)

    def drawable(text):
        return all(c in glyph for c in text)

    upper = [chr(c) for c in range(65, 91)]
    lower = [chr(c) for c in range(97, 123)]
    word = sorted({n for c, n in glyph.items() if not c.isspace()} - {glyph[" "]})
    digits = [glyph[str(d)] for d in range(10)]
    marks = [glyph[c] for c in "._:/"]

    # Renames first, so a phrase is whole when sentence case reaches it: a placeholder glyph
    # per phrase, then the phrase it stands for.
    pairs = [(k, v) for k, v in renames().items() if drawable(k) and drawable(v) and len(k) > 1]
    pairs.sort(key=lambda kv: -len(kv[0]))
    added = [f"pt.rename{i}" for i in range(len(pairs))]
    kept = [(k, v) for k, v in values().items() if drawable(k) and drawable(v)]
    kept.sort(key=lambda kv: -len(kv[0]))
    held = [f"pt.value{i}" for i in range(len(kept))]
    cells = sorted(CELLS.items(), key=lambda kv: -len(kv[0]))
    celled = [f"pt.cell{i}" for i in range(len(cells))]
    ways = sorted(DIRECTIONS.items(), key=lambda kv: -len(kv[0]))
    wayed = [f"pt.way{i}" for i in range(len(ways))]
    anys = list(ANY.items())
    anyed = [f"pt.any{i}" for i in range(len(anys))]
    types = sorted(TYPES.items(), key=lambda kv: -len(kv[0]))
    typed = [f"pt.type{i}" for i in range(len(types))]
    sums = sorted(SUMMARY.items(), key=lambda kv: -len(kv[0]))
    summed = [f"pt.sum{i}" for i in range(len(sums))]
    spans = sorted(RANGES.items(), key=lambda kv: -len(kv[0]))
    spanned = [f"pt.range{i}" for i in range(len(spans))]
    nodecells = list(NODECELLS.items())
    noded = [f"pt.node{i}" for i in range(len(nodecells))]
    zeros = list(ZEROS.items())
    zeroed = [f"pt.zero{i}" for i in range(len(zeros))]
    feet = list(FOOTER.items())
    footed = [f"pt.foot{i}" for i in range(len(feet))]
    kinds = list(KINDS.items())
    kinded = [f"pt.kind{i}" for i in range(len(kinds))]
    sched = [f"pt.day.{d}" for d in DAYS] + ["pt.to", "pt.daily"]
    sched += [f"pt.month{m}" for m in range(1, 13)]
    extra = celled + wayed + anyed + typed + summed + spanned + noded + zeroed + footed + kinded + sched + ["pt.none"]
    drawn = [f"pt.icon.{n}" for n in (TREE, ARROWS)]
    font.setGlyphOrder(font.getGlyphOrder() + added + held + extra + drawn + ["pt.ok", *WARNED])
    for name in added + held + extra + ["pt.ok", *WARNED]:
        font["glyf"].glyphs[name] = Glyph()
        font["hmtx"].metrics[name] = (0, 0)
        font["gvar"].variations[name] = []
    # A coloured copy of each letter the coloured words use: a composite of the letter, with
    # its advance, whose COLR layer is the letter, cut heavier, in its palette entry.
    paint = {}
    bold = instantiateVariableFont(TTFont(SOURCE), {"wght": HEAVY})

    def heavy(base):
        if base not in bold["glyf"].glyphs or bold["glyf"][base].numberOfContours == 0:
            return base
        name = f"pt.heavy.{base}"
        if name not in font["glyf"].glyphs:
            pen = TTGlyphPen(None)
            bold.getGlyphSet()[base].draw(DecomposingFilterPen(pen, bold.getGlyphSet()))
            shape = pen.glyph()
            shape.recalcBounds(font["glyf"])
            # Its wider advance shared out on both sides.
            nudge = (font["hmtx"].metrics[base][0] - bold["hmtx"].metrics[base][0]) // 2
            shape.coordinates.translate((nudge, 0))
            shape.recalcBounds(font["glyf"])
            font.setGlyphOrder(font.getGlyphOrder() + [name])
            font["glyf"].glyphs[name] = shape
            font["hmtx"].metrics[name] = (font["hmtx"].metrics[base][0], shape.xMin)
            font["gvar"].variations[name] = []
        return name

    def tint(base, entry):
        name = f"pt.colour{entry}.{base}"
        if name not in paint:
            paint[name] = (heavy(base), entry)
            letter = Glyph()
            letter.numberOfContours = -1
            part = GlyphComponent()
            part.glyphName, part.x, part.y, part.flags = base, 0, 0, 0
            letter.components = [part]
            font.setGlyphOrder(font.getGlyphOrder() + [name])
            font["glyf"].glyphs[name] = letter
            font["hmtx"].metrics[name] = font["hmtx"].metrics[base]
            font["gvar"].variations[name] = []
        return name

    def own(text):
        """A word beside a dot, in the text's colour: Chrome draws a phrase from one font."""
        return " ".join(tint(glyph[c], OWN) for c in text)

    for phrase, entry in COLOURED.items():
        for c in phrase:
            tint(glyph[c], entry)
    dimmed = [tint(d, SUBTLE) for d in digits]
    disc, advance = dot(font)
    font.setGlyphOrder(font.getGlyphOrder() + ["pt.dot"])
    font["glyf"].glyphs["pt.dot"] = disc
    disc.recalcBounds(font["glyf"])
    font["hmtx"].metrics["pt.dot"] = (advance, disc.xMin)
    font["gvar"].variations["pt.dot"] = []
    dots = {entry: tint("pt.dot", entry) for entry in (SUCCESS, DANGER, WARNING)}
    unit = font["head"].unitsPerEm / FONT_SIZE
    shifted = Glyph()
    shifted.numberOfContours = -1
    part = GlyphComponent()
    part.glyphName, part.x, part.y, part.flags = "pt.dot", round(CRUMB_GAP * unit), 0, 0
    shifted.components = [part]
    font.setGlyphOrder(font.getGlyphOrder() + ["pt.crumb"])
    font["glyf"].glyphs["pt.crumb"] = shifted
    font["hmtx"].metrics["pt.crumb"] = (round((CRUMB_GAP + DOT) * unit), round(CRUMB_GAP * unit))
    font["gvar"].variations["pt.crumb"] = []
    crumbs = {tag: tint("pt.crumb", entry) for tag, entry in CRUMBS.items()}
    quote = glyph["'"]
    printable = [glyph[chr(c)] for c in range(32, 127) if chr(c) in glyph]
    red = [tint(g, TEXT_DANGER) for g in printable]
    amber_words = {
        name: " ".join(tint(glyph[c], TEXT_WARNING) for c in word) for name, word in WARNED.items()
    }
    amber = [tint(g, TEXT_WARNING) for g in printable]
    for phrase in (*DOTTED, "OK"):
        own(phrase)
    ring, clip, store = spinner(font)
    font["COLR"] = buildCOLR(
        {**{n: [(base, entry)] for n, (base, entry) in paint.items()}, "pt.spin": ring},
        glyphMap=font.getReverseGlyphMap(),
        clipBoxes={"pt.spin": clip},
    )
    # Given the store, buildCOLR would write the coloured words as COLRv1 too, which fewer
    # browsers draw: they stay COLRv0 layers, and only the ring reads the store.
    font["COLR"].table.VarStore = store
    font["CPAL"] = buildCPAL(palettes())

    def painted(text):
        if text in DOTTED:
            return f"{dots[DOTTED[text]]} {own(text)}"
        entry = COLOURED.get(text)
        if entry is None:
            return seq(text)
        return " ".join(f"pt.colour{entry}.{glyph[c]}" for c in text)

    for name in drawn:
        shape = icon(font, name.removeprefix("pt.icon."))
        shape.recalcBounds(font["glyf"])
        font["glyf"].glyphs[name] = shape
        font["hmtx"].metrics[name] = (0, shape.xMin)
        font["gvar"].variations[name] = []
    # Advances then come from the glyph outlines' phantom points, which cover new glyphs.
    del font["HVAR"]

    space = glyph[" "]
    lines = [
        f"@UC = [{' '.join(glyph[c] for c in upper)}];",
        f"@W = [{' '.join(word)}];",
        f"@D = [{' '.join(digits)}];",
        f"@P = [{' '.join(marks)}];",
        # The userscript renames a label only when the phrase is all of it, so a phrase here
        # stands alone in its run: "Shutdown" becomes "Shut down", "Shutdown timeout" stays. A
        # run that follows a colon starts with its space.
        f"@ANY_GLYPH = [{' '.join(sorted(set(glyph.values())))}];",
        f"@INK = [{' '.join(sorted(set(glyph.values()) - {space}))}];",
        "lookup COLLAPSE {",
        *(
            rule
            for (k, _), p in zip(pairs, added)
            for rule in (
                f"  ignore sub {primed(k)} @ANY_GLYPH;",
                f"  ignore sub @INK {primed(k)};",
                f"  ignore sub @ANY_GLYPH {space} {primed(k)};",
                f"  sub {primed(k)} by {p};",
            )
        ),
        "} COLLAPSE;",
        f"@AN = [{' '.join(glyph[c] for c in upper + lower)} {' '.join(digits)}];",
        "lookup VCOLLAPSE {",
        *(f"  ignore sub @AN {primed(k)};" for k, _ in kept),
        *(f"  ignore sub {primed(k)} @AN;" for k, _ in kept),
        *(f"  sub {primed(k)} by {p};" for (k, _), p in zip(kept, held)),
        "} VCOLLAPSE;",
        "lookup CCOLLAPSE {",
        *(f"  ignore sub @AN {primed(k)};" for k, _ in cells),
        *(f"  ignore sub {primed(k)} @AN;" for k, _ in cells),
        *(f"  sub {primed(k)} by {p};" for (k, _), p in zip(cells, celled)),
        "} CCOLLAPSE;",
        # The same words for a table that leaves an empty cell blank, as the snapshots do.
        "lookup CKEEP {",
        *(f"  ignore sub @AN {primed(k)};" for k, _ in cells if k != "\u00a0"),
        *(f"  ignore sub {primed(k)} @AN;" for k, _ in cells if k != "\u00a0"),
        *(f"  sub {primed(k)} by {p};" for (k, _), p in zip(cells, celled) if k != "\u00a0"),
        "} CKEEP;",
        # A cell that is one plain space, as a user's name with neither part, reads as a dimmed dash.
        f"@ALL = [{' '.join(sorted(set(glyph.values())))}];",
        "lookup LONESPACE {",
        f"  ignore sub @ALL {space}';",
        f"  ignore sub {space}' @ALL;",
        f"  sub {space}' by pt.colour{SUBTLE}.{glyph['–']};",
        "} LONESPACE;",
        "lookup WCOLLAPSE {",
        *(f"  ignore sub @AN {primed(k)};" for k, _ in ways),
        *(f"  ignore sub {primed(k)} @AN;" for k, _ in ways),
        *(f"  sub {primed(k)} by {p};" for (k, _), p in zip(ways, wayed)),
        "} WCOLLAPSE;",
        "lookup ACOLLAPSE {",
        *(f"  ignore sub @AN {primed(k)};" for k, _ in anys),
        *(f"  ignore sub {primed(k)} @AN;" for k, _ in anys),
        *(f"  sub {primed(k)} by {p};" for (k, _), p in zip(anys, anyed)),
        "} ACOLLAPSE;",
        "lookup TCOLLAPSE {",
        *(f"  ignore sub @AN {primed(k)};" for k, _ in types),
        *(f"  ignore sub {primed(k)} @AN;" for k, _ in types),
        *(f"  sub {primed(k)} by {p};" for (k, _), p in zip(types, typed)),
        "} TCOLLAPSE;",
        "lookup RCOLLAPSE {",
        *(
            rule
            for (k, _), p in zip(spans, spanned)
            for rule in (
                f"  ignore sub {primed(k)} @ANY_GLYPH;",
                f"  ignore sub @ANY_GLYPH {primed(k)};",
                f"  sub {primed(k)} by {p};",
            )
        ),
        "} RCOLLAPSE;",
        "lookup NCOLLAPSE {",
        *(
            rule
            for (k, _), p in zip(nodecells, noded)
            for rule in (
                f"  ignore sub {primed(k)} @ANY_GLYPH;",
                f"  ignore sub @ANY_GLYPH {primed(k)};",
                f"  sub {primed(k)} by {p};",
            )
        ),
        "} NCOLLAPSE;",
        "lookup ZCOLLAPSE {",
        *(
            rule
            for (k, _), p in zip(zeros, zeroed)
            for rule in (
                f"  ignore sub {primed(k)} @ANY_GLYPH;",
                f"  ignore sub @ANY_GLYPH {primed(k)};",
                f"  sub {primed(k)} by {p};",
            )
        ),
        "} ZCOLLAPSE;",
        "lookup FCOLLAPSE {",
        *(
            rule
            for (k, _), p in zip(feet, footed)
            for rule in (
                f"  ignore sub {primed(k)} @ANY_GLYPH;",
                f"  ignore sub @ANY_GLYPH {primed(k)};",
                f"  sub {primed(k)} by {p};",
            )
        ),
        "} FCOLLAPSE;",
        "lookup KCOLLAPSE {",
        *(
            rule
            for (k, _), p in zip(kinds, kinded)
            for rule in (
                f"  ignore sub {primed(k)} @ANY_GLYPH;",
                f"  ignore sub @ANY_GLYPH {primed(k)};",
                f"  sub {primed(k)} by {p};",
            )
        ),
        "} KCOLLAPSE;",
        f"@DIM = [{' '.join(dimmed)}];",
        f"@NOT_D = [{' '.join(sorted(set(glyph.values()) - set(digits)))}];",
        "lookup GUESTID {",
        "  sub @DIM @D' by @DIM;",
        "  ignore sub @ANY_GLYPH @D';",
        *(f"  ignore sub @D'{' @D' * n} @NOT_D;" for n in range(ID_DIGITS)),
        "  sub @D' by @DIM;",
        "} GUESTID;",
        "lookup SCOLLAPSE {",
        *(f"  sub {seq(k)} by {p};" for (k, _), p in zip(sums, summed)),
        "} SCOLLAPSE;",
        "lookup UNBRACKET {",
        f"  sub {seq('(Uptime: ')} by pt.none;",
        f"  sub {glyph[')']} by pt.none;",
        "} UNBRACKET;",
        "lookup COMMA {",
        f"  sub {glyph[',']} by {glyph[',']} {space};",
        "} COMMA;",
        "lookup LOADS {",
        f"  sub {glyph[',']}' lookup COMMA @D;",
        "} LOADS;",
        "lookup EXPAND {",
        *(
            f"  sub {p} by {seq(v)};"
            for (_, v), p in zip(pairs + kept + ways + anys, added + held + wayed + anyed)
        ),
        *(f"  sub {p} by {seq(v)};" for (_, v), p in zip(sums, summed) if v),
        *(f"  sub {p} by {seq(v)};" for (_, v), p in zip(spans, spanned)),
        *(f"  sub {p} by {seq(v)};" for (_, v), p in zip(nodecells, noded)),
        *(f"  sub {p} by {seq(v)};" for (_, v), p in zip(zeros, zeroed)),
        *(f"  sub {p} by {seq(v)};" for (_, v), p in zip(feet, footed)),
        *(f"  sub {p} by {seq(v)};" for (_, v), p in zip(kinds, kinded)),
        *(f"  sub {p} by {painted(v)};" for (_, v), p in zip(cells, celled)),
        *(f"  sub {p} by pt.icon.{i} {seq(v)};" for (_, (i, v)), p in zip(types, typed)),
        "} EXPAND;",
        "lookup UNWRAP {",
        f"  sub [{glyph['(']} {quote}] by pt.none;",
        "} UNWRAP;",
        *(
            line
            for tag, name in crumbs.items()
            for line in (
                f"lookup DOT_{tag} {{",
                f"  sub [{glyph[')']} {quote}] by {name};",
                f"}} DOT_{tag};",
                f"lookup CRUMB_{tag} {{",
                f"  sub {glyph['(']}' lookup UNWRAP;",
                f"  sub {quote}' lookup UNWRAP @INK;",
                f"  sub {glyph[')']}' lookup DOT_{tag};",
                f"  sub @INK {quote}' lookup DOT_{tag};",
                f"}} CRUMB_{tag};",
                f"feature {tag} {{ lookup CRUMB_{tag}; }} {tag};",
            )
        ),
        "lookup LOWER {",
        *(f"  sub {glyph[u]} by {glyph[l]};" for u, l in zip(upper, lower)),
        "} LOWER;",
        "feature ss20 { lookup COLLAPSE; lookup EXPAND; } ss20;",
        "feature ss18 { lookup VCOLLAPSE; lookup EXPAND; } ss18;",
        "feature ss17 { lookup CCOLLAPSE; lookup LONESPACE; lookup EXPAND; } ss17;",
        "feature ss07 { lookup CKEEP; lookup EXPAND; } ss07;",
        "feature ss06 { lookup RCOLLAPSE; lookup EXPAND; } ss06;",
        "feature ss04 { lookup NCOLLAPSE; lookup EXPAND; } ss04;",
        "feature ss16 { lookup WCOLLAPSE; lookup EXPAND; } ss16;",
        "feature ss15 { lookup ACOLLAPSE; lookup EXPAND; } ss15;",
        "feature ss14 { lookup TCOLLAPSE; lookup EXPAND; } ss14;",
        "feature ss11 { lookup UNBRACKET; } ss11;",
        "feature cv90 { lookup FCOLLAPSE; lookup EXPAND; } cv90;",
        "lookup UNWAIT {",
        *(f"  sub {seq(w)} by pt.none;" for w in WAITS),
        "} UNWAIT;",
        "lookup WAIT {",
        *(f"  sub {seq(w)} by pt.spin;" for w in WAITS),
        "} WAIT;",
        "feature cv91 { lookup UNWAIT; } cv91;",
        "feature cv92 { lookup WAIT; } cv92;",
        "feature cv93 { lookup KCOLLAPSE; lookup EXPAND; } cv93;",
        "feature cv94 { lookup GUESTID; } cv94;",
        "feature ss12 { lookup ZCOLLAPSE; lookup SCOLLAPSE; lookup LOADS; lookup EXPAND; } ss12;",
        f"@PLAIN = [{' '.join(printable)}];",
        f"@RED = [{' '.join(red)}];",
        f"@AMBER = [{' '.join(amber)}];",
        "lookup REDDEN { sub @PLAIN by @RED; } REDDEN;",
        "lookup AMBER { sub @PLAIN by @AMBER; } AMBER;",
        "lookup STATUS {",
        f"  sub {seq('Error: ')} by {dots[DANGER]};",
        f"  sub {seq('OK')} by pt.ok;",
        *(f"  sub {seq(word)} by {name};" for name, word in WARNED.items()),
        "} STATUS;",
        "lookup MARK {",
        f"  sub pt.ok by {dots[SUCCESS]} {own('OK')};",
        *(f"  sub {name} by {dots[WARNING]} {word};" for name, word in amber_words.items()),
        "} MARK;",
        "lookup SPREAD {",
        f"  sub [{dots[DANGER]} @RED] @PLAIN' lookup REDDEN;",
        f"  sub [{dots[WARNING]} @AMBER] @PLAIN' lookup AMBER;",
        "} SPREAD;",
        "feature ss13 { lookup STATUS; lookup MARK; lookup SPREAD; } ss13;",
        *schedules(glyph, seq),
        "feature ss19 {",
    ]
    for n in range(REACH):
        gap = " @W" * n
        lines.append(f"  ignore sub {space} @UC'{gap} @UC;")
        lines.append(f"  ignore sub {space} @UC'{gap} @D;")
        lines.append(f"  ignore sub {space} @UC'{gap} @P @W;")
    for name in names():
        if drawable(name) and name[0].isupper() and len(name) > 1:
            lines.append(f"  ignore sub {space} {glyph[name[0]]}' {seq(name[1:])};")
    # A phrase wording.ts keeps as it is, such as "AMD Secure Encrypted Virtualization (SEV)".
    for phrase in (k for k, v in renaming().items() if k == v and drawable(k)):
        text = f" {phrase}"
        for at in (i for i in range(1, len(text)) if text[i - 1] == " " and text[i].isupper()):
            lines.append(f"  ignore sub {seq(text[:at])} {glyph[text[at]]}' {seq(text[at + 1:])};")
    lines.append(f"  sub {space} @UC' lookup LOWER @W;")
    lines.append("} ss19;")
    # "Create: Volume Group" reads "Create volume group", as wording.ts's label() has it.
    create = seq("Create")
    lines += [
        "lookup DROPCOLON {",
        f"  sub {glyph[':']} by pt.none;",
        "} DROPCOLON;",
        "lookup UNCOLON {",
        f"  ignore sub @ANY_GLYPH {create} {glyph[':']}';",
        f"  sub {create} {glyph[':']}' lookup DROPCOLON {space};",
        "} UNCOLON;",
        "feature ss20 { lookup UNCOLON; } ss20;",
    ]

    merge(font, "\n".join(lines))
    font.flavor = "woff2"
    plain = copy.deepcopy(font)
    for table in ("COLR", "CPAL"):
        del plain[table]
    for name in plain.getGlyphOrder():
        if name.startswith("pt.heavy."):
            plain["glyf"].glyphs[name] = Glyph()
    missing(font, {*paint, "pt.spin"})
    for path, made in ((TARGET, plain), (TINTED, font)):
        made.save(path)
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size} bytes")
    print(f"{len(pairs)} renames, {len(kept)} values")


if __name__ == "__main__":
    main()
