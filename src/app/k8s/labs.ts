export type LabMeta = {
  id: string;
  title: string;
  summary: string;
  href: string;
  tasks: string[]; // task ids, including "quiz"
  kind: "lab" | "practice";
};

export const labs: LabMeta[] = [
  {
    id: "reconcile",
    title: "1. Desired State & Reconciliation",
    summary: "Declare 3 replicas, then kill pods. Watch the controller loop converge actual state back to desired.",
    href: "/k8s/reconcile",
    tasks: ["scale-up", "self-heal", "scale-down", "quiz"],
    kind: "lab",
  },
  {
    id: "controlplane",
    title: "2. Life of kubectl apply",
    summary: "Trace one command through the API server, etcd, scheduler, controllers and kubelet.",
    href: "/k8s/control-plane",
    tasks: ["all-steps", "quiz"],
    kind: "lab",
  },
  {
    id: "services",
    title: "3. Services & NetworkPolicy",
    summary: "ClusterIP, NodePort and LoadBalancer routing, then lock the database down with a policy.",
    href: "/k8s/services",
    tasks: ["clusterip", "lb", "block", "allow", "quiz"],
    kind: "lab",
  },
  {
    id: "scheduling",
    title: "4. Scheduling & Resources",
    summary: "Requests, limits, taints and tolerations. Find out why a pod is stuck Pending.",
    href: "/k8s/scheduling",
    tasks: ["place", "pending", "toleration", "quiz"],
    kind: "lab",
  },
  {
    id: "hpa",
    title: "5. Autoscaling with HPA",
    summary: "Push traffic up and down and watch the HorizontalPodAutoscaler do its math.",
    href: "/k8s/autoscaling",
    tasks: ["scale-out", "max", "scale-in", "quiz"],
    kind: "lab",
  },
  {
    id: "rollouts",
    title: "6. Rolling Updates & Rollback",
    summary: "Ship v2 with zero downtime, then ship a broken v2 and roll it back before users notice.",
    href: "/k8s/rollouts",
    tasks: ["rollout", "bad-image", "rollback", "quiz"],
    kind: "lab",
  },
  {
    id: "storage",
    title: "7. Storage & Stateful Data",
    summary: "See what survives a restart: container disk vs a PersistentVolumeClaim.",
    href: "/k8s/storage",
    tasks: ["lose", "keep", "node-fail", "quiz"],
    kind: "lab",
  },
  {
    id: "rbac",
    title: "8. Config, Secrets & RBAC",
    summary: "Switch between viewer, editor and admin and see which kubectl verbs are allowed.",
    href: "/k8s/rbac",
    tasks: ["viewer", "secret", "admin", "quiz"],
    kind: "lab",
  },
  {
    id: "debug",
    title: "Practice: Debug in the Right Order",
    summary: "Three broken deployments. Run the diagnostic commands in the order that finds the root cause.",
    href: "/k8s/debug",
    tasks: ["image", "crash", "pending", "quiz"],
    kind: "practice",
  },
];
