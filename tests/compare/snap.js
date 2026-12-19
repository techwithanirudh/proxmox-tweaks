// Describes what is on screen: every visible element with its place, text and computed style.
() => {
  const styles = new Map();
  const index = (text) => {
    if (!styles.has(text)) styles.set(text, styles.size);
    return styles.get(text);
  };
  // Sizes and positions are compared as rectangles, which stay readable.
  const measured =
    /^(width|height|(min-|max-)?(inline|block)-size|top|left|right|bottom|inset.*|transform-origin|perspective-origin)$/;
  let initial;
  const defaults = () => {
    const probe = document.createElement("pt-probe");
    probe.style.all = "initial";
    document.body.append(probe);
    const style = getComputedStyle(probe);
    initial = new Map(
      [...style]
        .filter((name) => !measured.test(name) && !name.startsWith("--"))
        .map((name) => [name, style.getPropertyValue(name)])
    );
    probe.remove();
  };
  const changed = (style) => {
    let text = "";
    for (const [name, value] of initial) {
      const own = style.getPropertyValue(name);
      if (own !== value) text += `${name}: ${own}; `;
    }
    return text;
  };
  const pseudo = (element, name) => {
    const style = getComputedStyle(element, name);
    const { content } = style;
    if (content === "none" || content === "normal") return -1;
    return index(
      `box: ${style.width} ${style.height} ${style.top} ${style.left}; ${changed(style)}`
    );
  };
  const still = () => {
    for (const animation of document.getAnimations()) {
      const { iterations } = animation.effect?.getTiming() ?? {};
      if (iterations === Infinity) {
        animation.pause();
        animation.currentTime = 0;
      } else {
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
      }
    }
  };
  const round = (n) => Math.round(n * 10) / 10;
  const attributes = [
    "role",
    "title",
    "placeholder",
    "tabindex",
    "data-qtip",
    "href",
    "disabled",
    "type",
  ];
  const elements = () => {
    const found = [];
    const walk = (element, depth) => {
      for (const child of element.children) {
        if (/^(SCRIPT|STYLE|LINK|NOSCRIPT|PT-PROBE)$/.test(child.tagName))
          continue;
        if (getComputedStyle(child).display === "none") continue;
        found.push([child, depth]);
        walk(child, depth + 1);
      }
    };
    walk(document.body, 0);
    return found;
  };
  const take = () => {
    if (!initial) defaults();
    still();
    return elements().map(([element, depth]) => {
      const rect = element.getBoundingClientRect();
      const text = [...element.childNodes]
        .filter((node) => node.nodeType === 3)
        .map((node) => node.data.trim())
        .join(" ")
        .trim()
        .slice(0, 80);
      return [
        depth,
        element.tagName.toLowerCase(),
        [...element.classList]
          .filter((name) => !/\d{3,}|^pt-forced$/.test(name))
          .sort()
          .join("."),
        text,
        [rect.left, rect.top, rect.width, rect.height].map(round).join(" "),
        attributes
          .filter((name) => element.hasAttribute(name))
          .map((name) => `${name}=${element.getAttribute(name)}`)
          .concat(
            [...element.attributes]
              .filter(({ name }) => name.startsWith("aria-"))
              .map(({ name, value }) => `${name}=${value}`)
          )
          .join(" ")
          .replace(/ext-[\w-]+|[\w-]*-\d{3,}[\w-]*/g, "#"),
        index(changed(getComputedStyle(element))),
        pseudo(element, "::before"),
        pseudo(element, "::after"),
      ];
    });
  };
  // What every element would look like hovered, or focused and pressed, all at once.
  const states = {
    focus: /:(focus-visible|focus-within|focus|active)(?![\w-])/g,
    hover: /:hover(?![\w-])/g,
  };
  const forced = (state) => {
    const sheet = document.querySelector("#proxmox-tweaks");
    const css = sheet.textContent;
    const all = [...document.querySelectorAll("*")];
    sheet.textContent = css.replaceAll(states[state], ".pt-forced");
    for (const element of all) element.classList.add("pt-forced");
    try {
      return take();
    } finally {
      for (const element of all) element.classList.remove("pt-forced");
      sheet.textContent = css;
    }
  };
  window.SNAP = {
    forced,
    styles: () => [...styles.keys()],
    take,
    still,
  };
};
