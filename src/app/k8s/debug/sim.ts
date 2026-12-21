export type Cmd = { id: string; cmd: string; out: string; key?: boolean };
export type Scenario = {
  id: "image" | "crash" | "pending";
  title: string;
  symptom: string;
  cmds: Cmd[];
  causes: string[];
  answer: number;
  fix: string;
};

export const SCENARIOS: Scenario[] = [
  {
    id: "image",
    title: "ErrImagePull",
    symptom: "You deployed web:v3 and the pods never start.",
    cmds: [
      { id: "get", cmd: "kubectl get pods", out: "NAME          READY   STATUS             RESTARTS   AGE\nweb-5c4d-x1   0/1     ImagePullBackOff   0          3m" },
      { id: "logs", cmd: "kubectl logs web-5c4d-x1", out: 'Error from server (BadRequest): container "web" in pod "web-5c4d-x1" is waiting to start: trying and failing to pull image' },
      {
        id: "describe",
        cmd: "kubectl describe pod web-5c4d-x1",
        key: true,
        out: "Events:\n  Warning  Failed   kubelet  Failed to pull image \"registry.io/web:v33\": not found\n  Warning  Failed   kubelet  Error: ErrImagePull\n  Normal   BackOff  kubelet  Back-off pulling image \"registry.io/web:v33\"",
      },
      { id: "nodes", cmd: "kubectl get nodes", out: "NAME     STATUS   ROLES    AGE\nnode-1   Ready    <none>   9d\nnode-2   Ready    <none>   9d" },
    ],
    causes: ["Node ran out of disk", "Image tag does not exist (typo v33)", "Readiness probe failing", "NetworkPolicy blocks the registry"],
    answer: 1,
    fix: "kubectl set image deploy/web web=registry.io/web:v3",
  },
  {
    id: "crash",
    title: "CrashLoopBackOff",
    symptom: "Pods start, then restart again and again.",
    cmds: [
      { id: "get", cmd: "kubectl get pods", out: "NAME          READY   STATUS             RESTARTS   AGE\napi-8b7c-q2   0/1     CrashLoopBackOff   6          4m" },
      { id: "describe", cmd: "kubectl describe pod api-8b7c-q2", out: "State: Waiting (CrashLoopBackOff)\nLast State: Terminated  Exit Code: 1\nEvents:\n  Warning  BackOff  kubelet  Back-off restarting failed container" },
      { id: "logs", cmd: "kubectl logs api-8b7c-q2", out: "(empty: this container only just restarted)" },
      {
        id: "logs-prev",
        cmd: "kubectl logs api-8b7c-q2 --previous",
        key: true,
        out: "panic: environment variable DATABASE_URL is required\n  at config.load (main.js:12)",
      },
    ],
    causes: ["Missing DATABASE_URL config", "Image cannot be pulled", "No node has enough CPU", "Service selector is wrong"],
    answer: 0,
    fix: "kubectl set env deploy/api DATABASE_URL=...   (or fix the ConfigMap/Secret reference)",
  },
  {
    id: "pending",
    title: "Pending forever",
    symptom: "A new pod shows Pending and is never scheduled.",
    cmds: [
      { id: "get", cmd: "kubectl get pods", out: "NAME          READY   STATUS    RESTARTS   AGE\nbig-6f1a-m9   0/1     Pending   0          10m" },
      { id: "logs", cmd: "kubectl logs big-6f1a-m9", out: "Error: container has not been created yet (pod is not scheduled)" },
      {
        id: "describe",
        cmd: "kubectl describe pod big-6f1a-m9",
        key: true,
        out: "Events:\n  Warning  FailedScheduling  default-scheduler\n  0/3 nodes are available: 3 Insufficient cpu.\nRequests: cpu: 16",
      },
      { id: "top", cmd: "kubectl top nodes", out: "NAME     CPU(cores)   CPU%\nnode-1   400m         10%\nnode-2   350m         9%\n# usage is low; the problem is requested, not used, CPU" },
    ],
    causes: ["Container is crashing", "Pod requests 16 CPU, more than any node can reserve", "Bad image tag", "etcd is down"],
    answer: 1,
    fix: "Lower resources.requests.cpu, or add larger nodes",
  },
];
