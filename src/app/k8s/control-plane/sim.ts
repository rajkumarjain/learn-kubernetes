export type Comp = "kubectl" | "api" | "etcd" | "sched" | "cm" | "kubelet" | "runtime";

export const COMPS: { id: Comp; name: string; role: string; plane: "client" | "control" | "node" }[] = [
  { id: "kubectl", name: "kubectl", role: "CLI. Sends your YAML to the API server over HTTPS.", plane: "client" },
  { id: "api", name: "API Server", role: "The front door. Authenticates, authorizes, validates, then persists. Everything else talks to it, never to each other.", plane: "control" },
  { id: "etcd", name: "etcd", role: "Consistent key-value store. The only place cluster state really lives.", plane: "control" },
  { id: "cm", name: "Controller Manager", role: "Runs the reconcile loops: Deployment → ReplicaSet → Pods.", plane: "control" },
  { id: "sched", name: "Scheduler", role: "Picks a node for every pod that has none, using filters and scores.", plane: "control" },
  { id: "kubelet", name: "kubelet", role: "Agent on each node. Watches for pods assigned to it and makes them real.", plane: "node" },
  { id: "runtime", name: "Container runtime", role: "containerd/CRI-O. Pulls the image and starts containers.", plane: "node" },
];

export type Step = { title: string; active: Comp[]; text: string; out: string };

export const STEPS: Step[] = [
  {
    title: "1. kubectl apply",
    active: ["kubectl", "api"],
    text: "kubectl reads deployment.yaml and POSTs it to the API server. The server authenticates you, checks RBAC and runs admission and schema validation.",
    out: "$ kubectl apply -f deployment.yaml\ndeployment.apps/web created",
  },
  {
    title: "2. Persist to etcd",
    active: ["api", "etcd"],
    text: "The API server writes the Deployment object to etcd. At this instant the desired state exists, but no pod does.",
    out: "$ kubectl get deploy web\nNAME   READY   UP-TO-DATE   AVAILABLE\nweb    0/3     0            0",
  },
  {
    title: "3. Controllers create pods",
    active: ["cm", "api"],
    text: "The Deployment controller notices a new Deployment through a watch and creates a ReplicaSet. The ReplicaSet controller then creates 3 Pod objects. They have no node yet.",
    out: "$ kubectl get rs,pods\nreplicaset.apps/web-7d9f   3   0   0\npod/web-7d9f-a1   0/1   Pending   <none>\npod/web-7d9f-b2   0/1   Pending   <none>\npod/web-7d9f-c3   0/1   Pending   <none>",
  },
  {
    title: "4. Scheduler binds nodes",
    active: ["sched", "api"],
    text: "The scheduler sees pods with an empty nodeName. It filters nodes that cannot fit them (resources, taints, affinity), scores the rest, and writes a binding back through the API server.",
    out: "$ kubectl get pods -o wide\nweb-7d9f-a1   Pending   node-1\nweb-7d9f-b2   Pending   node-2\nweb-7d9f-c3   Pending   node-3",
  },
  {
    title: "5. kubelet starts containers",
    active: ["kubelet", "runtime"],
    text: "Each kubelet watches for pods bound to its node. It asks the container runtime to pull the image and start the containers, then reports status back.",
    out: "$ kubectl get pods\nweb-7d9f-a1   1/1   Running   0   9s\nweb-7d9f-b2   1/1   Running   0   9s\nweb-7d9f-c3   1/1   Running   0   10s",
  },
  {
    title: "6. Steady state",
    active: ["cm", "kubelet"],
    text: "Nothing is finished. Controllers keep watching and kubelets keep reporting. Delete a pod and the loop from step 3 runs again.",
    out: "$ kubectl get deploy web\nNAME   READY   UP-TO-DATE   AVAILABLE\nweb    3/3     3            3",
  },
];
