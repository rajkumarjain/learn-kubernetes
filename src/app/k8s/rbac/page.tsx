"use client";
import { useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Tasks } from "../ui";
import { CMDS, RESOURCES, Role, VERBS, can, run } from "./sim";

const ROLES: Role[] = ["viewer", "editor", "admin"];

type Line = { role: Role; cmd: string; ok: boolean; out: string; id: string };

export default function RbacLab() {
  const [role, setRole] = useState<Role>("viewer");
  const [lines, setLines] = useState<Line[]>([]);

  const exec = (id: string) => {
    const c = CMDS.find((x) => x.id === id)!;
    const r = run(role, c);
    setLines((l) => [...l, { role, cmd: c.cmd, id, ...r }]);
  };

  const tasks = [
    { id: "viewer", text: "As viewer, try to delete a pod and get Forbidden.", done: lines.some((l) => l.role === "viewer" && l.id === "delete-pod" && !l.ok) },
    { id: "secret", text: "Read the Secret as editor or admin and notice the value is only base64.", done: lines.some((l) => l.id === "get-secret" && l.ok) },
    { id: "admin", text: "As admin, delete the Secret successfully.", done: lines.some((l) => l.role === "admin" && l.id === "delete-secret" && l.ok) },
  ];

  return (
    <Shell
      title="Lab 8: Config, Secrets & RBAC"
      intro="Keep configuration out of images with ConfigMaps and Secrets, then use RBAC roles to decide who may read or change what."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <Panel title="Act as">
            <div className="mb-4 flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <Btn key={r} active={role === r} onClick={() => setRole(r)}>
                  {r}
                </Btn>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500">
                  <tr>
                    <th className="py-1 pr-3 font-normal">resource</th>
                    {VERBS.map((v) => (
                      <th key={v} className="px-3 py-1 text-center font-normal">{v}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {RESOURCES.map((res) => (
                    <tr key={res} className="border-t border-slate-800">
                      <td className="py-1.5 pr-3 font-mono text-slate-300">{res}</td>
                      {VERBS.map((v) => (
                        <td key={v} className="px-3 py-1.5 text-center">
                          {can(role, v, res) ? <span className="text-emerald-400">✓</span> : <span className="text-slate-600">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title={`Run a command as ${role}`}>
            <div className="mb-4 flex flex-col gap-1.5">
              {CMDS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => exec(c.id)}
                  className="rounded border border-slate-800 px-3 py-1.5 text-left font-mono text-xs text-slate-300 hover:border-sky-500"
                >
                  $ {c.cmd}
                </button>
              ))}
            </div>
            <pre className="min-h-40 overflow-x-auto whitespace-pre-wrap rounded bg-slate-950 p-3 font-mono text-xs leading-5">
              {lines.length === 0 && <span className="text-slate-600">Click a command above.</span>}
              {lines.map((l, i) => (
                <span key={i}>
                  <span className="text-sky-300">[{l.role}] $ {l.cmd}</span>
                  {"\n"}
                  <span className={l.ok ? "text-emerald-300/90" : "text-red-400"}>{l.out}</span>
                  {"\n\n"}
                </span>
              ))}
            </pre>
            <div className="mt-2">
              <Btn onClick={() => setLines([])}>Clear</Btn>
            </div>
          </Panel>
        </div>

        <Aside>
          <Tasks lab="rbac" tasks={tasks} />
          <Notes>
            <p>
              <b>ConfigMap</b> holds non-sensitive settings; <b>Secret</b> holds credentials. Both are injected as env vars or files
              so one image runs in dev and prod.
            </p>
            <p>
              Secrets are <b>base64-encoded, not encrypted</b>, unless you enable encryption at rest in etcd or use an external
              secrets manager. The real protection is RBAC: be stingy with <code>get secrets</code>.
            </p>
            <p>
              RBAC = <b>Role</b> (verbs on resources) + <b>RoleBinding</b> (who gets it). Use <code>kubectl auth can-i delete pods --as dev</code>{" "}
              to test. ClusterRole/ClusterRoleBinding do the same cluster-wide.
            </p>
          </Notes>
          <Quiz
            lab="rbac"
            questions={[
              {
                q: "Is a Kubernetes Secret encrypted by default?",
                options: ["Yes, AES-256", "No, only base64-encoded", "Yes, by the kubelet", "Only in kube-system"],
                answer: 1,
                why: "Anyone allowed to read it can decode it. Enable encryption at rest and restrict access.",
              },
              {
                q: "Which pair grants a user permissions inside one namespace?",
                options: ["ClusterRole + Node", "Role + RoleBinding", "Pod + Service", "Secret + ConfigMap"],
                answer: 1,
                why: "A Role defines permissions; a RoleBinding attaches them to users or service accounts.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
