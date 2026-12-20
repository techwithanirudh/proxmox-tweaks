const drawn = new WeakMap<Element, string>();

const sameShape = (a: Node, b: Node) =>
  a.childNodes.length === b.childNodes.length &&
  [...a.childNodes].every((n, i) => n.nodeName === b.childNodes[i].nodeName);

function copyAttributes(from: Element, to: HTMLElement | SVGElement) {
  for (const { name, value } of from.attributes) {
    if (to.getAttribute(name) !== value) {
      to.setAttribute(name, value);
    }
  }
  for (const { name } of [...to.attributes]) {
    if (!from.hasAttribute(name) && !Object.hasOwn(to.dataset, "keepStyle")) {
      to.removeAttribute(name);
    }
  }
}

function update(el: Element, next: Element) {
  if (!sameShape(el, next)) {
    el.replaceChildren(...next.childNodes);
    return;
  }
  for (const [i, now] of [...el.childNodes].entries()) {
    const then = next.childNodes[i];
    if (now instanceof Element) {
      copyAttributes(then as Element, now as HTMLElement | SVGElement);
      update(now, then as Element);
    } else if (now.nodeValue !== then.nodeValue) {
      now.nodeValue = then.nodeValue;
    }
  }
}

export function patch(el: Element, html: string) {
  if (drawn.get(el) === html) {
    return;
  }
  drawn.set(el, html);
  const next = document.createElement(el.tagName);
  next.innerHTML = html;
  update(el, next);
}
