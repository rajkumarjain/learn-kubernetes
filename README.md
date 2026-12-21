# Kubernetes Explorer

An interactive Kubernetes course in the same style as Kafka Explorer: a landing page with a live self-healing demo, eight hands-on isometric labs, a debugging practice scenario and a kubectl cheat sheet. Inspired by https://kubernetes-made-simple.vercel.app/.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

## Routes

| Route | What it is |
|---|---|
| `/` | Landing: live reconciliation demo, why Kubernetes, cluster anatomy |
| `/labs` | Lab index with saved progress |
| `/k8s/reconcile` | Lab 1: desired state, controller loop, self-healing |
| `/k8s/control-plane` | Lab 2: life of `kubectl apply` through every component |
| `/k8s/services` | Lab 3: ClusterIP / NodePort / LoadBalancer, NetworkPolicy |
| `/k8s/scheduling` | Lab 4: requests, taints, tolerations, Pending pods |
| `/k8s/autoscaling` | Lab 5: HPA math and stabilization |
| `/k8s/rollouts` | Lab 6: rolling update, broken release, rollback |
| `/k8s/storage` | Lab 7: container disk vs PVC, node failure |
| `/k8s/rbac` | Lab 8: ConfigMap, Secret and RBAC roles |
| `/k8s/debug` | Practice: diagnose three broken deployments |
| `/commands` | Copy-on-click kubectl cheat sheet |

## Structure

```
src/app
  page.tsx, hero-demo.tsx, layout.tsx, globals.css
  labs/  commands/        index and cheat sheet
  k8s/
    iso.tsx               isometric SVG primitives (shared with Kafka Explorer)
    scene.tsx             ClusterScene: nodes as slabs, pods as boxes
    ui.tsx, progress.ts   shared lab UI and localStorage progress
    labs.ts               lab registry
    <lab>/                page.tsx plus a pure sim.ts engine
```

Each `sim.ts` is a pure TypeScript module with no React, so the logic (controller loop, scheduler filter/score, HPA formula, rolling update with maxSurge/maxUnavailable) can be tested on its own.
