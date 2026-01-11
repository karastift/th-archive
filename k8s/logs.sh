#!/usr/bin/env bash
# Script: pod-logs-local.sh
# Usage:   sudo ./pod-logs-local.sh <pod-name> [container-name]
# Example: sudo ./pod-logs-local.sh th-archive-migrations-5q6m4
#          sudo ./pod-logs-local.sh th-archive-backend-78d88fb6b8-72th7

set -euo pipefail

POD_NAME="${1:-}"
CONTAINER="${2:-}"   # optional

if [[ -z "$POD_NAME" ]]; then
    echo "Error: Pod name is required"
    echo "Usage: $0 <pod-name> [container-name]"
    exit 1
fi

if [[ $EUID -ne 0 ]]; then
    echo "This script must be run as root (sudo)"
    exit 1
fi

LOG_BASE="/var/log/pods"

# Find pod directory (usually starts with namespace_podname_uid)
POD_DIR=$(find "$LOG_BASE" -maxdepth 1 -type d -name "*${POD_NAME}*" 2>/dev/null | head -n 1)

if [[ -z "$POD_DIR" || ! -d "$POD_DIR" ]]; then
    echo "Error: Cannot find pod directory for '$POD_NAME'"
    echo "Tried to find something like: $LOG_BASE/*${POD_NAME}*"
    ls -ld "$LOG_BASE"/*"${POD_NAME}"* 2>/dev/null || true
    exit 2
fi

echo "Found pod directory: ${POD_DIR}"

# If container name was given, try to use it
if [[ -n "$CONTAINER" ]]; then
    CONTAINER_DIR=$(find "$POD_DIR" -maxdepth 1 -type d -name "$CONTAINER" 2>/dev/null | head -n 1)
else
    # Take first container directory (most common when there's only one)
    CONTAINER_DIR=$(find "$POD_DIR" -maxdepth 1 -type d ! -name '.' | head -n 1)
fi

if [[ -z "$CONTAINER_DIR" || ! -d "$CONTAINER_DIR" ]]; then
    echo "Error: Cannot find container directory"
    echo "Available containers:"
    find "$POD_DIR" -maxdepth 1 -type d ! -name '.' | xargs -n1 basename || true
    exit 3
fi

echo "Using container dir: ${CONTAINER_DIR}"

# Find the latest .log file (usually 0.log is current, but sometimes rotated)
LATEST_LOG=$(find "$CONTAINER_DIR" -type f -name "*.log" -print0 2>/dev/null \
    | xargs -0 ls -t \
    | head -n 1)

if [[ -z "$LATEST_LOG" ]]; then
    echo "No log files found in ${CONTAINER_DIR}"
    ls -la "$CONTAINER_DIR"
    exit 4
fi

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "Showing logs from: ${LATEST_LOG}"
echo "Pod:       ${POD_NAME}"
echo "Container: $(basename "$CONTAINER_DIR")"
echo "═══════════════════════════════════════════════════════════════"
echo ""

# Color stderr lines red (optional but helpful)
cat "$LATEST_LOG" | sed '
    s/^[^ ]* stderr /[31m&[0m/;
    s/^[^ ]* stdout /&/;
'

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "End of log file"
echo "(use tail -f \"$LATEST_LOG\" to follow live)"