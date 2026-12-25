"use client";
import { useToast } from "../toast";
import { disksOf } from "./disks";
import { PickField, Shown, TextField, Tick, at } from "./fields";
import type { FieldProps } from "./fields";
import { Disks, Flags, Table, Tags } from "./lists";
import { useLook } from "./look";
import type { FormState } from "./use";

function Button({ item, state }: FieldProps) {
  const { Glyph } = useLook();
  const toast = useToast();
  const { t = "", ic } = item;
  const adds = t === "Add" && "disksize" in state.first && item.b[0] < 100;
  const press = () => {
    if (!adds) {
      toast(`${t} is off in the demo.`);
      return;
    }
    const disks = disksOf(state);
    const next = String(Math.max(...disks.map(Number)) + 1);
    state.set("#disks", [...disks, next].join(","));
    state.set("#disk", next);
  };
  return (
    <button type="button" className="fx-btn" style={at(item.b)} onClick={press}>
      {ic && <Glyph name={ic} />}
      <span>{t}</span>
    </button>
  );
}

/** Proxmox's own text fields are a field high, or taller when they wrap. */
const heightOf = (height: number) => {
  if (height > 24) {
    return "tall";
  }
  return height > 20 ? "soft" : "";
};

const MAP = "OpenStreetMap";

/** A note, with the one link Proxmox has in its notes. */
function Linked({ text }: { text: string }) {
  const [before = "", after] = text.split(MAP);
  if (after === undefined) {
    return text;
  }
  return (
    <>
      {before}
      <a href="https://www.openstreetmap.org" target="_blank" rel="noreferrer">
        {MAP}
      </a>
      {after}
    </>
  );
}

function TabRow({ item, state }: FieldProps) {
  const { Choice } = useLook();
  const { o: names = [] } = item;
  return (
    <div className="fx-tabs" style={at(item.b)}>
      <Choice
        label="Pages"
        options={names}
        value={names[state.tab] ?? ""}
        onChange={(name) => state.set("#tab", String(names.indexOf(name)))}
      />
    </div>
  );
}

function ItemView({ item, state }: FieldProps) {
  const props = { item, state };
  switch (item.k) {
    case "area":
    case "number":
    case "password":
    case "text": {
      return <TextField {...props} />;
    }
    case "pick": {
      return <PickField {...props} />;
    }
    case "check":
    case "radio": {
      return <Tick {...props} />;
    }
    case "show": {
      return <Shown {...props} />;
    }
    case "grid": {
      return <Table item={item} />;
    }
    case "flags": {
      return <Flags {...props} />;
    }
    case "disks": {
      return <Disks {...props} />;
    }
    case "tags": {
      return <Tags {...props} />;
    }
    case "tabs": {
      return <TabRow {...props} />;
    }
    case "btn": {
      // the tag list draws this one itself
      return item.t === "Add tag" ? null : <Button {...props} />;
    }
    case "set": {
      return (
        <fieldset className="fx-set" style={at(item.b)}>
          {item.t && <legend>{item.t}</legend>}
        </fieldset>
      );
    }
    case "line": {
      return <hr className="fx-line" style={at(item.b)} />;
    }
    default: {
      return (
        <p
          className={`fx-text ${item.k} ${heightOf(item.b[3])}`}
          style={at(item.b)}
        >
          <Linked text={item.t ?? ""} />
        </p>
      );
    }
  }
}

/** The fields of a window or of one step, each where Proxmox puts it. */
export function FormView({ state }: { state: FormState }) {
  const { form, tab } = state;
  return (
    <div
      key={tab}
      className="fx-form"
      style={at([0, 0, 0, form.h])}
      data-tab={tab}
    >
      {form.f.map((item, i) => (
        <ItemView
          key={`${item.k}-${item.n ?? item.t}-${i}`}
          {...{ item, state }}
        />
      ))}
    </div>
  );
}
