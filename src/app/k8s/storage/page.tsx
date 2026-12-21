"use client";
import { useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Tasks } from "../ui";
import { Store, failNode, makeStore, recover, restart, write } from "./sim";

function Files({ title, files, tone }: { title: string; files: string[]; tone: string }) {
  return (
    <div className="rounded-lg border border-slate-800 p-3">
      <h3 className={`mb-2 text-xs uppercase tracking-wide ${tone}`}>{title}</h3>
      <div className="flex min-h-16 flex-wrap content-start gap-1.5">
        {files.length === 0 && <span className="text-xs text-slate-600">empty</span>}
        {files.map((f) => (
          <span key={f} className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-xs">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function StorageLab() {
  const [s, setS] = useState<Store>(makeStore);

  const tasks = [
    { id: "lose", text: "Write a few rows, restart the pod, and see /tmp (container disk) come back empty.", done: s.flags.lose },
    { id: "keep", text: "Confirm the same rows are still in /data, backed by the PVC.", done: s.flags.keep },
    { id: "node-fail", text: "Fail node-1, then recover it and see the data return with the new pod.", done: s.flags.nodeFail },
  ];

  return (
    <Shell
      title="Lab 7: Storage & Stateful Data"
      intro="A container's filesystem dies with the container. A PersistentVolumeClaim is a separate object that outlives pods and is re-attached to whichever pod claims it."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <Panel title={`Pod db-${s.pod.id} on node-1 ${s.nodeDown ? "(node DOWN)" : ""}`}>
            <div className="mb-4 flex flex-wrap gap-2">
              <Btn onClick={() => setS(write(s))} disabled={!s.pod.up}>Write a row</Btn>
              <Btn onClick={() => setS(restart(s))} disabled={!s.pod.up}>♻ Restart pod</Btn>
              <Btn onClick={() => setS(failNode(s))} disabled={s.nodeDown}>💥 Fail node-1</Btn>
              <Btn onClick={() => setS(recover(s))} disabled={!s.nodeDown}>Recover node-1</Btn>
              <Btn onClick={() => setS(makeStore())}>Reset</Btn>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Files title="/tmp: container writable layer" files={s.vol.ephemeral} tone="text-amber-400" />
              <Files title="/data: PersistentVolumeClaim data-db" files={s.vol.persistent} tone="text-emerald-400" />
            </div>
            <div className="mt-4 text-sm">
              Pod status:{" "}
              <span className={s.pod.up ? "text-emerald-400" : "text-amber-300"}>{s.pod.up ? "Running" : "Pending (volume stuck in a dead node's zone)"}</span>
            </div>
          </Panel>

          <Panel title="Events">
            <pre className="h-44 overflow-y-auto whitespace-pre-wrap rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300/90">{s.log.join("\n")}</pre>
          </Panel>

          <Panel title="pvc.yaml">
            <pre className="overflow-x-auto rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-sky-300">{`apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data-db
spec:
  accessModes: [ReadWriteOnce]   # one node at a time
  storageClassName: standard
  resources:
    requests:
      storage: 1Gi`}</pre>
          </Panel>
        </div>

        <Aside>
          <Tasks lab="storage" tasks={tasks} />
          <Notes>
            <p>
              <b>PV</b> is the actual storage, <b>PVC</b> is the request for it, and a <b>StorageClass</b> lets the cluster
              provision PVs on demand. Pods mount the claim, never the volume directly.
            </p>
            <p>
              <b>ReadWriteOnce</b> lets one node mount the volume read-write, so a stateful pod may wait for its volume to detach
              before moving. <b>ReadWriteMany</b> needs a shared filesystem (NFS, EFS).
            </p>
            <p>
              For databases use a <b>StatefulSet</b>: stable names (<code>db-0</code>), ordered rollout, and one PVC per replica. The{" "}
              <code>reclaimPolicy</code> decides whether deleting the claim also deletes the data.
            </p>
          </Notes>
          <Quiz
            lab="storage"
            questions={[
              {
                q: "A pod restarts. Which data survives?",
                options: ["Everything in the container", "Only files on a mounted PVC", "Only files in /tmp", "Nothing"],
                answer: 1,
                why: "The container's writable layer is discarded; the PVC lives on independently.",
              },
              {
                q: "You need stable identity plus per-replica disks for a database. Use…",
                options: ["Deployment", "DaemonSet", "StatefulSet", "Job"],
                answer: 2,
                why: "StatefulSets give each replica a stable name and its own PVC via volumeClaimTemplates.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
