#!/usr/bin/env bash
set -euo pipefail

CLUSTER_NAME=${CLUSTER_NAME:-k3s-default}

require() {
  if ! command -v "$1" >/dev/null 2>&1; then
    if command -v error >/dev/null 2>&1; then
      error "required command '$1' not found in PATH"
    else
      echo "Error: required command '$1' not found in PATH" >&2
    fi
    exit 1
  fi
}

ensure_namespace() {
  ns="$1"
  if kubectl get namespace "$ns" >/dev/null 2>&1; then
    echo "Namespace '$ns' already exits."
  else
    echo "Creating namespace '$ns'..."
    kubectl create namespace "$ns"
  fi
}

ensure_helm_repo() {
  name="$1"
  url="$2"
  if helm repo list 2>/dev/null | awk 'NR>1 {print $1}' | grep -qx "$name"; then
    echo "Helm repo '$name' already present."
  else
    echo "Adding helm repo '$name'..."
    helm repo add "$name" "$url"
  fi
  echo "Updating helm repos..."
  helm repo update
}

ensure_k3d_cluster() {
  name="$1"
  echo "Checking k3d cluster '$name'..."
  if k3d cluster list | awk 'NR>1 {print $1}' | grep -qx "$name"; then
    echo "Cluster '$name' already exists."
  else
    echo "Creating k3d cluster '$name'..."
    k3d cluster create "$name" \
      --port '8080:80@loadbalancer' \
      --port '8443:443@loadbalancer'
  fi
}

verify_kubectl_context() {
  expected="$1"
  current=$(kubectl config current-context 2>/dev/null || echo "")

  if kubectl config get-contexts -o name 2>/dev/null | grep -qx "$expected"; then
    note "Found expected kubectl context '$expected'."
  else
    warn "expected kubectl context '$expected' not found."
    note "To add and switch: k3d kubeconfig merge '${CLUSTER_NAME}' --switch-context"
    note "Then: kubectl config use-context '$expected'"
    error "Aborting to avoid deploying to the wrong cluster."
    exit 1
  fi

  if [ "$current" = "$expected" ]; then
    note "kubectl context OK: '$current'."
  else
    warn "current kubectl context is '${current:-<none>}' but expected '$expected'."
    note "To switch: kubectl config use-context '$expected'"
    error "Aborting to avoid deploying to the wrong cluster."
    exit 1
  fi
}

# --- Output formatting -----------------------------------------------------

enable_colors=0
if [ -t 1 ] && command -v tput >/dev/null 2>&1 && [ -z "${NO_COLOR:-}" ]; then
  if [ "$(tput colors 2>/dev/null || echo 0)" -ge 8 ]; then
    enable_colors=1
  fi
fi

if [ "$enable_colors" -eq 1 ]; then
  BOLD="\033[1m"; RED="\033[31m"; GREEN="\033[32m"; YELLOW="\033[33m"; BLUE="\033[34m"; MAGENTA="\033[35m"; CYAN="\033[36m"; RESET="\033[0m"
else
  BOLD=""; RED=""; GREEN=""; YELLOW=""; BLUE=""; MAGENTA=""; CYAN=""; RESET=""
fi

header() {
  # Prints a bold cyan section header as === Title ===
  printf "%b=== %s ===%b\n" "$BOLD$CYAN" "$1" "$RESET"
}

note() {
  printf "%b%s%b\n" "$CYAN" "$1" "$RESET"
}

warn() {
  printf "%bWarning:%b %s\n" "$YELLOW$BOLD" "$RESET" "$1" >&2
}

error() {
  printf "%bError:%b %s\n" "$RED$BOLD" "$RESET" "$1" >&2
}

decode_b64_here() {
  # Decodes a base64 string using macOS (-D) or GNU (--decode) without piping.
  input="$1"
  if decoded=$(base64 -D <<<"$input" 2>/dev/null); then
    echo "$decoded"
    return 0
  fi
  if decoded=$(base64 --decode <<<"$input" 2>/dev/null); then
    echo "$decoded"
    return 0
  fi
  return 1
}

print_secret_b64() {
  # Args: namespace, secretName, fieldKey, label
  ns="$1"; name="$2"; field="$3"; label="$4"
  printf "%b%s:%b " "$BOLD" "$label" "$RESET"
  for i in {1..30}; do
    pw_b64=$(kubectl get secret "$name" -n "$ns" -o jsonpath="{.data.$field}" 2>/dev/null || echo "")
    if [ -n "$pw_b64" ]; then
      if decoded=$(decode_b64_here "$pw_b64"); then
        echo "$decoded"
        return 0
      else
        echo "(unable to decode)"
        return 1
      fi
    fi
    sleep 2
  done
  echo "(not available yet)"
}


header "Preflight: Checking required tools"
require docker
require k3d
require kubectl
require helm
echo "All required tools are available (docker, k3d, kubectl, helm)."


echo
header "Cluster: ensure k3d '${CLUSTER_NAME}' exists"
ensure_k3d_cluster "$CLUSTER_NAME"

echo
header "Kubectl context: verify expected target"
EXPECTED_CTX="k3d-${CLUSTER_NAME}"
verify_kubectl_context "$EXPECTED_CTX"


echo
header "Observability: Prometheus & Grafana"
ensure_namespace monitoring
ensure_helm_repo prometheus-community https://prometheus-community.github.io/helm-charts
echo "Installing/upgrading kube-prometheus-stack..."
helm upgrade --install kube-prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring

echo
header "Observability: Kubernetes Dashboard"
ensure_namespace kubernetes-dashboard
echo "Applying upstream Dashboard manifest (v2.7.0)..."
kubectl apply -f https://raw.githubusercontent.com/kubernetes/dashboard/v2.7.0/aio/deploy/recommended.yaml
echo "Waiting for Kubernetes Dashboard deployment..."
kubectl -n kubernetes-dashboard rollout status deploy/kubernetes-dashboard --timeout=180s || true

# echo
# echo "=== Observability: Elasticsearch, Kibana, Filebeat ==="
# ensure_namespace elastic-system
# ensure_helm_repo elastic https://helm.elastic.co

# echo "Installing/upgrading Elasticsearch (single-node)..."
# helm upgrade --install elasticsearch elastic/elasticsearch \
#   --namespace elastic-system \
#   --set replicas=1 \
#   --set resources.requests.cpu="500m" \
#   --set resources.requests.memory="1Gi"

# echo "Installing/upgrading Kibana..."
# helm upgrade --install my-kibana elastic/kibana \
#   --namespace elastic-system \
#   --version 8.5.1

# echo "Installing/upgrading Filebeat..."
# helm upgrade --install filebeat elastic/filebeat \
#   --namespace elastic-system \
#   --set elasticsearch.hosts="{http://elasticsearch-master:9200}"


echo
header "Build images"
echo "Building backend image..."
docker build -t karastift/backend-th-archive:local-dev ./backend

echo "Building frontend image..."
docker build -t karastift/frontend-th-archive:local-dev ./frontend

echo
header "Import images into k3d '${CLUSTER_NAME}'"
echo "Importing backend image..."
k3d image import -c "$CLUSTER_NAME" karastift/backend-th-archive:local-dev

echo "Importing frontend image..."
k3d image import -c "$CLUSTER_NAME" karastift/frontend-th-archive:local-dev


echo
header "Apply k8s manifests"
if [ ! -d k8s/overlays/local ]; then
  error "missing kustomize path 'k8s/overlays/local/'."
  exit 1
fi
echo "Applying Kubernetes manifests (kustomize: overlays/local)..."
kubectl apply -k k8s/overlays/local/

echo
header "Wait for rollouts"
echo "Waiting for deployments to become ready..."
kubectl rollout status deploy/th-archive-backend --timeout=180s || true
kubectl rollout status deploy/th-archive-frontend --timeout=180s || true

echo
header "Access URLs"
printf "%bFrontend:%b %bhttp://localhost:8080/%b\n" "$BOLD" "$RESET" "$BLUE" "$RESET"
printf "%bBackend API:%b %bhttp://localhost:8080/api%b\n" "$BOLD" "$RESET" "$BLUE" "$RESET"
printf "%bGrafana:%b %bhttp://grafana.local:8080/%b %s\n" "$BOLD" "$RESET" "$BLUE" "$RESET" "(add to /etc/hosts → 127.0.0.1 grafana.local)"
printf "%bPrometheus:%b %bhttp://prometheus.local:8080/%b %s\n" "$BOLD" "$RESET" "$BLUE" "$RESET" "(add to /etc/hosts → 127.0.0.1 prometheus.local)"
printf "%bKubernetes Dashboard:%b %bhttp://dashboard.local:8080/%b %s\n" "$BOLD" "$RESET" "$BLUE" "$RESET" "(add to /etc/hosts; may require TLS/port-forward)"
# echo "Kibana: port-forward with 'kubectl -n elastic-system port-forward svc/my-kibana-kibana 5601:5601' then http://localhost:5601"

echo
header "Credentials"
printf "%bGrafana username:%b admin\n" "$BOLD" "$RESET"
print_secret_b64 monitoring kube-prometheus-grafana admin-password "Grafana password"
echo
# Dashboard admin token (admin-user SA is applied via kustomize base/admin)
printf "%bKubernetes Dashboard token:%b " "$BOLD" "$RESET"
for i in {1..20}; do
  if token=$(kubectl -n kubernetes-dashboard create token admin-user 2>/dev/null); then
    echo "$token"
    break
  fi
  sleep 2
  if [ "$i" -eq 20 ]; then
    echo "(not available yet)"
  fi
done
# echo "Elasticsearch username: elastic"
# print_secret_b64 elastic-system elasticsearch-master-credentials password "Elasticsearch password"