export interface Member {
  text: string;
  documented: boolean;
}
export type Members = Map<string, Member>;

export interface ClassInfo {
  name: string;
  parent?: string;
  mixins: string[];
  xtypes: string[];
  singleton: boolean;
  members: Members;
  statics: Members;
  made?: string;
}
export const classes = new Map<string, ClassInfo>();
export const alternates = new Map<string, string>();

export const classNamed = (name: string) =>
  classes.get(alternates.get(name) ?? name);

export const put = (
  to: Members,
  name: string,
  text: string,
  documented: boolean
) => {
  if (name && (!to.has(name) || (documented && !to.get(name)?.documented))) {
    to.set(name, { documented, text });
  }
};
