import type { FormState } from "./use";

type Read = Pick<FormState, "text">;

const BUSES: Record<string, string> = {
  IDE: "ide",
  SATA: "sata",
  "VirtIO Block": "virtio",
};

/** The numbers of the disks a new guest gets. The first is 0. */
export const disksOf = ({ text }: Read) => (text("#disks") || "0").split(",");

/** What a disk is called: rootfs and mp0 for a container, scsi0 for a VM. */
export function diskName({ first, valueOf }: FormState, disk: string) {
  if (!("controller" in first)) {
    return disk === "0" ? "rootfs" : `mp${Number(disk) - 1}`;
  }
  const bus = BUSES[String(valueOf("controller", disk))] ?? "scsi";
  return `${bus}${valueOf("deviceid", disk)}`;
}
