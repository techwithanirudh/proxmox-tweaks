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

Run it after changing wording.ts, with fontTools and brotli installed:

    python3 tools/lite-font.py

It writes src/styles/lite/inter-lite.woff2, which build.ts embeds in the lite style.
"""

import re
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"
TARGET = ROOT / "src/styles/lite/inter-lite.woff2"
WORDING = (ROOT / "src/scripts/lib/wording.ts").read_text()

# Words the userscript renames in tables and menus outside wording.ts.
EXTRA = {
    "Path/Target": "Path or target",
    "Maximal Workers/bulk-action": "Workers per bulk action",
}
KEY_VALUE = (ROOT / "src/scripts/tables/key-value.ts").read_text()
# The value rewrite key-value.ts does with a regular expression.
VALUE_EXTRA = {"1 sockets": "1 socket", "1 cores": "1 core"}
# Longest context a capital is checked against, in characters after it.
REACH = 16


def between(start, end):
    at = WORDING.index(start) + len(start)
    return WORDING[at : WORDING.index(end, at)]


def names():
    return re.findall(r'"([^"]+)"', between("const NAMES = new Set([", "]);"))


def renames():
    body = between("const RENAME: Record<string, string> = {", "\n};")
    pattern = r'^\s*(?:"(?P<q>[^"]+)"|(?P<b>[A-Za-z_]\w*)):\s*"(?P<v>[^"]+)"'
    pairs = {m["q"] or m["b"]: m["v"] for m in re.finditer(pattern, body, re.M | re.S)}
    pairs.update(EXTRA)
    return {k: v for k, v in pairs.items() if k != v}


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


def main():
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
    font.setGlyphOrder(font.getGlyphOrder() + added + held)
    for name in added + held:
        font["glyf"].glyphs[name] = Glyph()
        font["hmtx"].metrics[name] = (0, 0)
        font["gvar"].variations[name] = []
    # Advances then come from the glyph outlines' phantom points, which cover new glyphs.
    del font["HVAR"]

    space = glyph[" "]
    lines = [
        f"@UC = [{' '.join(glyph[c] for c in upper)}];",
        f"@W = [{' '.join(word)}];",
        f"@D = [{' '.join(digits)}];",
        f"@P = [{' '.join(marks)}];",
        "lookup COLLAPSE {",
        *(f"  sub {seq(k)} by {p};" for (k, _), p in zip(pairs, added)),
        "} COLLAPSE;",
        f"@AN = [{' '.join(glyph[c] for c in upper + lower)} {' '.join(digits)}];",
        "lookup VCOLLAPSE {",
        *(f"  ignore sub @AN {primed(k)};" for k, _ in kept),
        *(f"  ignore sub {primed(k)} @AN;" for k, _ in kept),
        *(f"  sub {primed(k)} by {p};" for (k, _), p in zip(kept, held)),
        "} VCOLLAPSE;",
        "lookup EXPAND {",
        *(f"  sub {p} by {seq(v)};" for (_, v), p in zip(pairs + kept, added + held)),
        "} EXPAND;",
        "lookup LOWER {",
        *(f"  sub {glyph[u]} by {glyph[l]};" for u, l in zip(upper, lower)),
        "} LOWER;",
        "feature ss20 { lookup COLLAPSE; lookup EXPAND; } ss20;",
        "feature ss18 { lookup VCOLLAPSE; lookup EXPAND; } ss18;",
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
    lines.append(f"  sub {space} @UC' lookup LOWER @W;")
    lines.append("} ss19;")

    merge(font, "\n".join(lines))
    font.flavor = "woff2"
    font.save(TARGET)
    print(f"{TARGET.relative_to(ROOT)}: {len(pairs)} renames, {len(kept)} values, {TARGET.stat().st_size} bytes")


if __name__ == "__main__":
    main()
