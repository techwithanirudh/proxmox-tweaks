/** Tables in titled groups, ported from the userscript's .pt-grouped (ui/_table.scss). */
export const GROUPS = `
@layer components {
.lp-rows.grouped {
  margin: -2px;
  padding: 2px;
  background: none;
  box-shadow: none;
}
.lp-rows.grouped > .group {
  border-radius: 8px;
  background: var(--elevated);
  box-shadow: 0 0 0 1px var(--hairline);
}
.lp-rows.grouped > .group + .group {
  margin-top: 20px;
}
.lp-rows.grouped .body {
  border-radius: 8px;
  background: var(--base);
  box-shadow: var(--ring-fill);
}
/* tables/groups.ts pins a group's heading and columns while its rows scroll */
.lp-group {
  position: sticky;
  z-index: 2;
  top: -2px;
  height: 39px;
  margin: -2px -2px 0;
  padding: 10px 22px 8px;
  background: var(--page, var(--canvas));
  color: var(--subtle);
}
.lp-group::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 2px 2px -12px;
  border-radius: 8px;
  background: var(--elevated);
  box-shadow: 0 0 0 1px var(--hairline);
}
@supports (animation-timeline: scroll()) {
  .lp-rows.grouped {
    mask-image: linear-gradient(
      #000 calc(100% - var(--lp-fade-bottom) * var(--lp-scrolls) * 24px),
      transparent
    );
  }
}
.lp-rows.grouped .lp-row.head {
  z-index: 3;
  top: 35px;
  border-radius: 8px 8px 0 0;
  box-shadow: var(--ring-fill);
  clip-path: inset(-1px -1px 0);
}
.lp-bare .lp-rows.grouped {
  scrollbar-width: none;
}
}
`;
