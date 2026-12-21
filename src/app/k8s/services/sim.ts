export type SvcType = "ClusterIP" | "NodePort" | "LoadBalancer";
export type Source = "internet" | "pod";

export type Route = { ok: boolean; hops: string[]; backend: number | null; reason: string };

export const BACKENDS = 3;

/** Walk a request from a source to one of the backend pods behind a Service. */
export function route(type: SvcType, source: Source, rr: number): Route {
  const backend = rr % BACKENDS;
  const dst = `web-pod-${backend + 1}`;
  if (source === "pod") {
    return {
      ok: true,
      hops: ["client pod", "Service 10.96.0.20:80", "kube-proxy rules", dst],
      backend,
      reason: "In-cluster traffic uses the Service's virtual IP. kube-proxy rewrites it to a healthy pod IP.",
    };
  }
  if (type === "ClusterIP") {
    return {
      ok: false,
      hops: ["internet", "✕ no route"],
      backend: null,
      reason: "ClusterIP is only reachable from inside the cluster. Use NodePort, LoadBalancer or an Ingress.",
    };
  }
  if (type === "NodePort") {
    return {
      ok: true,
      hops: ["internet", "node-2:30080", "kube-proxy rules", dst],
      backend,
      reason: "Every node opens the same high port. Works, but clients must know a node IP and port.",
    };
  }
  return {
    ok: true,
    hops: ["internet", "Cloud LB 34.1.2.3:80", "node-2:30080", "kube-proxy rules", dst],
    backend,
    reason: "A cloud load balancer is provisioned in front of the NodePort and gives you a stable external IP.",
  };
}

export const yamlFor = (type: SvcType) =>
  `apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  type: ${type}
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 8080${type === "NodePort" ? "\n    nodePort: 30080" : ""}`;

/* ---------------- NetworkPolicy ---------------- */

export type Tier = "frontend" | "api" | "db";

/** Without a policy everything talks to everything. The policy only admits the api tier to the db. */
export function reach(from: Tier, to: Tier, policyOnDb: boolean): { ok: boolean; why: string } {
  if (to !== "db" || !policyOnDb) {
    return { ok: true, why: "No NetworkPolicy selects the target, so all ingress is allowed (Kubernetes default)." };
  }
  if (from === "api") return { ok: true, why: "Policy 'db-allow-api' has an ingress rule for pods labelled tier=api." };
  return { ok: false, why: "db is selected by a policy and no ingress rule matches tier=" + from + ", so the packet is dropped." };
}

export const policyYaml = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-allow-api
spec:
  podSelector:
    matchLabels: { tier: db }
  policyTypes: [Ingress]
  ingress:
  - from:
    - podSelector:
        matchLabels: { tier: api }
    ports:
    - port: 5432`;
