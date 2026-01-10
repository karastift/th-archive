# run the app in a local k3d/k8s cluster.
## Prerequisites
- Docker, k3d, and kubectl installed.
## 1) Create the cluster
Maps localhost:8080 to the load balancer on port 80.
```bash
k3d cluster create k3s-default \
  --port '8080:80@loadbalancer' \
  --port '8443:443@loadbalancer'
```
## 2) Build and import images
### Frontend
Ensure `NEXT_PUBLIC_API_BASE` is set to `/api`.
```bash
cd frontend
docker build --build-arg NEXT_PUBLIC_API_BASE=/api -t karastift/frontend-th-archive:latest .
k3d image import karastift/frontend-th-archive:latest -c k3s-default
```
### Backend
```bash
cd ../backend
docker build -t karastift/backend-th-archive:latest .
k3d image import karastift/backend-th-archive:latest -c k3s-default
```
## 3) Deploy resources
Applies Postgres, MinIO, backend, frontend, and the Alembic job.
```bash
cd ../k8s
kubectl apply -k .
```
## 4) Verify and access
```bash
kubectl apply -f backend/servicemonitor.yaml
kubectl apply -f ingress
kubectl get pods -A
open http://localhost:8080
```
## Configuration notes
- Review/edit config maps and secrets before applying: [k8s/config/frontend-configmap.yaml](../k8s/config/frontend-configmap.yaml), [k8s/config/backend-configmap.yaml](../k8s/config/backend-configmap.yaml), and [k8s/config/secrets.yaml](../k8s/config/secrets.yaml).
- Ingress resources are TODO in kustomization; access is via the k3d load balancer.
