import { HomeLayout } from "fumadocs-ui/layouts/home";
import { getPressContext } from "fumapress";
import type { ReactNode } from "react";

import type { app } from "../../press.config";

/** A landing page in the site's top bar: the logo, Docs, search, theme switch and GitHub. */
export async function Shell({ children }: { children: ReactNode }) {
  const { nav, links, githubUrl, themeSwitch, searchToggle } =
    await getPressContext<typeof app>().getLayoutProps({ lang: undefined });
  return (
    <HomeLayout
      nav={nav}
      links={[{ text: "Docs", url: "/docs" }, ...(links ?? [])]}
      githubUrl={githubUrl}
      themeSwitch={themeSwitch}
      searchToggle={searchToggle}
    >
      {children}
    </HomeLayout>
  );
}
