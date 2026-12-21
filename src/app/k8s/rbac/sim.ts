export type Role = "viewer" | "editor" | "admin";
export type Verb = "get" | "create" | "delete";
export type Resource = "pods" | "configmaps" | "deployments" | "secrets";

export const RULES: Record<Role, Partial<Record<Resource, Verb[]>>> = {
  viewer: { pods: ["get"], configmaps: ["get"], deployments: ["get"] },
  editor: { pods: ["get", "create", "delete"], configmaps: ["get", "create", "delete"], deployments: ["get", "create", "delete"], secrets: ["get"] },
  admin: {
    pods: ["get", "create", "delete"],
    configmaps: ["get", "create", "delete"],
    deployments: ["get", "create", "delete"],
    secrets: ["get", "create", "delete"],
  },
};

export const RESOURCES: Resource[] = ["pods", "configmaps", "deployments", "secrets"];
export const VERBS: Verb[] = ["get", "create", "delete"];

export const can = (role: Role, verb: Verb, res: Resource) => !!RULES[role][res]?.includes(verb);

export type Cmd = { id: string; cmd: string; verb: Verb; res: Resource; okOut: string };

export const CMDS: Cmd[] = [
  { id: "get-pods", cmd: "kubectl get pods", verb: "get", res: "pods", okOut: "NAME        READY   STATUS    AGE\nweb-7d9f-a1 1/1     Running   2h" },
  { id: "get-cm", cmd: "kubectl get configmap app-config -o yaml", verb: "get", res: "configmaps", okOut: "data:\n  LOG_LEVEL: info\n  FEATURE_X: \"true\"" },
  { id: "get-secret", cmd: "kubectl get secret db-pass -o yaml", verb: "get", res: "secrets", okOut: "data:\n  password: czNjcjN0UEBzcw==\n# base64 is encoding, NOT encryption:\n# echo czNjcjN0UEBzcw== | base64 -d  →  s3cr3tP@ss" },
  { id: "create-cm", cmd: "kubectl create configmap extra --from-literal=a=1", verb: "create", res: "configmaps", okOut: "configmap/extra created" },
  { id: "delete-pod", cmd: "kubectl delete pod web-7d9f-a1", verb: "delete", res: "pods", okOut: 'pod "web-7d9f-a1" deleted' },
  { id: "delete-deploy", cmd: "kubectl delete deployment web", verb: "delete", res: "deployments", okOut: 'deployment.apps "web" deleted' },
  { id: "delete-secret", cmd: "kubectl delete secret db-pass", verb: "delete", res: "secrets", okOut: 'secret "db-pass" deleted' },
];

export function run(role: Role, c: Cmd): { ok: boolean; out: string } {
  if (can(role, c.verb, c.res)) return { ok: true, out: c.okOut };
  return {
    ok: false,
    out: `Error from server (Forbidden): ${c.res} is forbidden: User "${role}" cannot ${c.verb} resource "${c.res}" in namespace "default"`,
  };
}
