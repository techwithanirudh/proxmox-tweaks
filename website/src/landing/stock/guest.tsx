"use client";
import type { Resource } from "../data";
import { amountOf, cpusOf, guestOf, share } from "../guest";
import type { Guest } from "../guest";
import { Uptime } from "../summary";
import { useToast } from "../toast";
import { BoxPanel, Info } from "./box";
import { Btn } from "./controls";
import { Fa } from "./icon";
import { Tool } from "./tool";

interface Shown {
  guest: Guest;
  running: boolean;
  lxc: boolean;
}

const useSay = () => {
  const toast = useToast();
  return (what: string) => () => toast(`${what} is off in the demo.`);
};

const amount = (value: number) => (value ? amountOf(value) : "0 B");

function UsageFacts({ guest, running, lxc }: Shown) {
  const cpu = running ? guest.cpu : 0;
  const [used, of] = guest.memory;
  const memory = running ? share(guest.memory) : 0;
  return (
    <>
      <Info label="CPU usage" icon="cpu" part={cpu}>
        {`${cpu.toFixed(2)}% of ${cpusOf(guest)}`}
      </Info>
      <Info label="Memory usage" icon="ram" part={memory}>
        {`${memory.toFixed(2)}% (${amount(running ? used : 0)} of ${amount(of)})`}
      </Info>
      {lxc ? (
        <Info label="SWAP usage" icon="refresh" part={0}>
          N/A
        </Info>
      ) : (
        <Info label="Host memory usage" icon="ram">
          {running ? "131.60 MiB" : "0 B"}
        </Info>
      )}
      {lxc && running && guest.disk ? (
        <Info label="Bootdisk size" icon="hdd-o" part={share(guest.disk)}>
          {`${share(guest.disk).toFixed(2)}% (${amount(guest.disk[0])} of ${amount(guest.disk[1])})`}
        </Info>
      ) : (
        <Info label="Bootdisk size" icon="hdd-o">
          {guest.size}
        </Info>
      )}
    </>
  );
}

function Addresses({ guest, running, lxc }: Shown) {
  const say = useSay();
  return (
    <Info label="IPs" icon="exchange">
      {running && guest.address ? (
        <>
          {guest.address.split(", ").map((address) => (
            <span key={address} className="block">
              {address}
            </span>
          ))}
          <Btn label="More" onPress={say("More")} />
        </>
      ) : (
        <>{lxc ? "No network information" : "No Guest Agent configured"}</>
      )}
    </Info>
  );
}

function Notes({ guest }: { guest: Guest }) {
  const say = useSay();
  return (
    <BoxPanel
      title="Notes"
      tools={
        <>
          <button
            type="button"
            aria-label="Edit notes"
            onClick={say("Edit")}
            className="edit"
          >
            <Fa name="pencil-square-o" />
          </button>
          <Tool kind="right" label="Collapse" onPress={say("Collapse")} />
        </>
      }
      height={315}
    >
      <div className="st-notes">{guest.notes}</div>
    </BoxPanel>
  );
}

/** What a guest is doing, and its notes. */
export function GuestStatus({ item }: { item: Resource }) {
  const guest = guestOf(item);
  if (!guest) {
    return null;
  }
  const running = item.running === true;
  const lxc = item.kind === "lxc";
  const shown = { guest, lxc, running };
  return (
    <div className="st-pair">
      <BoxPanel
        title={
          running ? (
            <>
              {item.name} (Uptime: <Uptime key={item.id} from={guest.uptime} />)
            </>
          ) : (
            item.name
          )
        }
        tools={
          <span className="os">
            {guest.os && (
              <>
                <Fa name="alpine" />
                {guest.os}
              </>
            )}
            <Fa name="info-circle" className="ml-2" />
          </span>
        }
        height={315}
      >
        <div className="st-guest">
          <Info label="Status" icon="info">
            {running ? "running" : "stopped"}
          </Info>
          <Info label="HA State" icon="heartbeat">
            {guest.ha.toLowerCase()}
          </Info>
          <Info label="Node" icon="building">
            pt-test
          </Info>
          {lxc && (
            <Info label="Unprivileged" icon="lock">
              Yes
            </Info>
          )}
          <div className="gap" />
          <UsageFacts {...shown} />
          <div className="gap" />
          <Addresses {...shown} />
        </div>
      </BoxPanel>
      <Notes guest={guest} />
    </div>
  );
}
